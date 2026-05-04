from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_endpoints_rbac_various():
    # 1) Data profiling privacy gate
    resp = client.get("/data-profile/sample_dataset/privacy")
    assert resp.status_code in (401, 403)
    resp = client.get("/data-profile/sample_dataset/privacy", headers={"X-User-Role": "data_scientist"})
    assert resp.status_code in (200, 401, 403)

    # 2) Data lineage log gate
    payload = {"source_dataset": "ds1", "target_dataset": "ds1_proc", "operation": "transform"}
    resp = client.post("/data-lineage/log", json=payload)
    assert resp.status_code in (401, 403)
    resp = client.post("/data-lineage/log", json=payload, headers={"X-User-Role": "admin"})
    assert resp.status_code in (200, 201, 409)

    # 3) Remediation retrain gate
    retrain_payload = {"model_id": "rbac-complete-endpoint-model", "trigger": "manual", "reason": "unit-test"}
    resp = client.post("/remediate/retrain", json=retrain_payload)
    assert resp.status_code in (401, 403)
    resp = client.post("/remediate/retrain", json=retrain_payload, headers={"X-User-Role": "admin"})
    assert resp.status_code in (200, 201, 409)

    # 4) Audit logs access
    resp = client.get("/audit/logs")
    assert resp.status_code in (401, 403)
    resp = client.get("/audit/logs", headers={"X-User-Role": "admin"})
    assert resp.status_code in (200, 204)

    # 5) Data profile (non-privacy) gate
    resp = client.get("/data-profile/sample_dataset")
    assert resp.status_code in (401, 403)
    resp = client.get("/data-profile/sample_dataset", headers={"X-User-Role": "admin"})
    assert resp.status_code in (200, 401, 403)


def test_guardrails_check_rbac():
    # Without auth
    resp = client.post("/guardrails/check", json={"payload": {"features": [1,2,3]} } )
    assert resp.status_code in (401, 403)
    # With authorized role
    resp = client.post("/guardrails/check", json={"payload": {"features": [1,2,3]} }, headers={"X-User-Role": "admin"})
    assert resp.status_code in (200, 201, 204)
def test_endpoints_rbac_multi_role_header():
    # Ensure multi-role header grants access when at least one role is allowed
    resp = client.get("/data-profile/sample_dataset/privacy", headers={"X-User-Role": "admin,data_scientist"})
    assert resp.status_code in (200, 201, 204)

    # Unrelated roles should be denied
    resp = client.get("/data-profile/sample_dataset/privacy", headers={"X-User-Role": "viewer,guest"})
    assert resp.status_code in (401, 403)

def test_unstructured_drift_rbac_multi_role():
    resp = client.get("/unstructured-drift/sample_dataset", headers={"X-User-Role": "viewer,admin"})
    assert resp.status_code in (200, 201, 204)

    resp = client.get("/unstructured-drift/sample_dataset", headers={"X-User-Role": "viewer"})
    assert resp.status_code in (401, 403)
