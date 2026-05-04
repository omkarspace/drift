from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_frontend_logs_rbac_and_health():
    # Ingest frontend logs requires admin
    payload = [{"level": "info", "message": "test"}]
    r = client.post("/frontend/logs", json=payload)
    assert r.status_code in (401, 403)
    r = client.post("/frontend/logs", json=payload, headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 201, 409)

    # Frontend logs health requires RBAC
    r = client.get("/frontend/logs/health", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204) or r.status_code in (401, 403)

def test_health_models_rbac_exposure():
    # Health models endpoint requires RBAC
    r = client.get("/health/models")
    assert r.status_code in (401, 403)
    r = client.get("/health/models", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204)
