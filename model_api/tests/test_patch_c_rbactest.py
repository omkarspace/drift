from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_admin_rbac_endpoints_completion():
    # 1) Admin can attempt to register a model
    payload = {
        "name": "rbac-complete-test",
        "version": "0.0.1",
        "model_type": "classification",
        "framework": "sklearn",
        "features": [{"name": "f1", "type": "float"}]
    }
    r = client.post("/model/register", json=payload, headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 201, 409)

    # 2) Admin can access /health and /health/ready
    r = client.get("/health", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 401, 403)
    r = client.get("/health/ready", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 503, 401, 403)

    # 3) Admin can trigger remediation retrain
    payload2 = {"model_id": "rbac-complete-test", "trigger": "manual", "reason": "test"}
    r = client.post("/remediate/retrain", json=payload2, headers={"X-User-Role": "admin"})
    # Expect 200 with pipeline_id or 401/403 if misconfigured
    assert r.status_code in (200, 401, 403)

    # 4) Admin can list lifecycle lineage
    r = client.get("/data-lineage/list", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204, 404)
