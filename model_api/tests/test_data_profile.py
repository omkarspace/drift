from fastapi.testclient import TestClient

from model_api.app.main import app

client = TestClient(app)


def test_data_profile_endpoint_returns_profile():
    resp = client.get("/data-profile/sample_dataset")
    assert resp.status_code == 200
    data = resp.json()
    assert "dataset" in data
    assert data["dataset"] == "sample_dataset"
    assert "profile" in data
    profile = data["profile"]
    assert "row_count" in profile
    assert "columns" in profile
    assert isinstance(profile["columns"], list)
    if profile["columns"]:
        first = profile["columns"][0]
        assert "name" in first
        assert "stats" in first


def test_data_profile_privacy_rbac():
    resp = client.get("/data-profile/sample_dataset/privacy")
    assert resp.status_code in (401, 403)
    resp = client.get(
        "/data-profile/sample_dataset/privacy",
        headers={"X-User-Role": "data_scientist"},
    )
    assert resp.status_code in (200, 401, 403)


def test_data_profile_privacy_multi_role():
    resp = client.get(
        "/data-profile/sample_dataset/privacy",
        headers={"X-User-Role": "admin,data_scientist"},
    )
    assert resp.status_code in (200, 201, 204)
    resp = client.get(
        "/data-profile/sample_dataset/privacy", headers={"X-User-Role": "viewer,guest"}
    )
    assert resp.status_code in (401, 403)
