from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_unstructured_drift_requires_rbac():
    r = client.get("/unstructured-drift/sample_dataset")
    assert r.status_code in (401, 403)


def test_unstructured_drift_with_role():
    r = client.get(
        "/unstructured-drift/sample_dataset", headers={"X-User-Role": "admin"}
    )
    assert r.status_code == 200
    data = r.json()
    assert "dataset" in data and data["dataset"] == "sample_dataset"
    assert "drift" in data
    assert "score" in data["drift"]


def test_unstructured_drift_with_multiple_roles():
    # Multiple roles, one of which is allowed
    r = client.get(
        "/unstructured-drift/sample_dataset", headers={"X-User-Role": "viewer,admin"}
    )
    assert r.status_code in (200, 201, 204)


def test_unstructured_drift_with_invalid_roles():
    r = client.get(
        "/unstructured-drift/sample_dataset", headers={"X-User-Role": "viewer"}
    )
    assert r.status_code in (401, 403)
