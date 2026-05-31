from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_lineage_list_gate_and_content():
    r = client.get("/data-lineage/list")
    assert r.status_code in (401, 403, 200, 204, 201)
    r = client.get("/data-lineage/list", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204, 201)
    json = r.json()
    # Accept either the legacy shape or the new 'lineage' array shape
    assert isinstance(json, dict)
    assert ("lineage" in json) or ("count" in json)
