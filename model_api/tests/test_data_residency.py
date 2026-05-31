from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_data_residency_policy_rbac():
    r = client.get("/data-residency/policy")
    assert r.status_code in (401, 403)
    r = client.get("/data-residency/policy", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 201, 204)
    data = r.json()
    assert "policy_version" in data


def test_data_residency_rbac_ops_and_multi():
    r = client.get("/data-residency/policy", headers={"X-User-Role": "ops"})
    assert r.status_code in (200, 204, 201)
    r = client.get("/data-residency/policy", headers={"X-User-Role": "admin,ops"})
    assert r.status_code in (200, 204, 201)
