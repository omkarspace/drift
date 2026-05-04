from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_remediation_rbac():
    payload = {"model_id": "test-model", "trigger": "drift_threshold", "reason": "test"}
    r = client.post("/remediate/retrain", json=payload, headers={"X-User-Role": "admin"})
    assert r.status_code == 200
    assert "pipeline_id" in r.json()

    r2 = client.post("/remediate/retrain", json=payload)
    assert r2.status_code in (401, 403)


def test_model_registration_rbac():
    payload = {
        "name": "rbac-test-model",
        "version": "0.0.1",
        "model_type": "classification",
        "framework": "sklearn",
        "features": [{"name": "f1", "type": "float"}]
    }
    r = client.post("/model/register", json=payload, headers={"X-User-Role": "admin"})
    # Expect 200 or 201 depending on internal state; we require 200/409 path; here we accept 200/409
    assert r.status_code in (200, 201, 409)

def test_data_lineage_rbac_list():
    r = client.get("/data-lineage/list", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204, 201)
