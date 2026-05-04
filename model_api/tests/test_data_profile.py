import json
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
