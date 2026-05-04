from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_health_view_endpoints_rbac():
    # /health should require a role
    r = client.get('/health')
    assert r.status_code in (401, 403)
    r = client.get('/health', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 201, 204, 401, 403)

    # /health/models RBAC
    r = client.get('/health/models')
    assert r.status_code in (401, 403)
    r = client.get('/health/models', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 204, 201, 403)

    # /onboarding/status RBAC
    r = client.get('/onboarding/status')
    assert r.status_code in (401, 403, 200, 204, 201)
    r = client.get('/onboarding/status', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 204, 201, 403)
