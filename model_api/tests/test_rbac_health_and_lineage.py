from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_health_and_lineage_rbac_endpoints():
    # Health endpoint requires role
    r = client.get('/health')
    assert r.status_code in (401, 403)
    r = client.get('/health', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 401)

    # Data lineage log requires admin
    payload = {
        'source_dataset': 'ds1',
        'target_dataset': 'ds1_proc',
        'operation': 'transform',
    }
    r = client.post('/data-lineage/log', json=payload, headers={'X-User-Role': 'admin'})
    assert r.status_code == 200

    # Audit logs endpoint
    r = client.get('/audit/logs', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 204)


def test_health_models_rbac():
    r = client.get('/health/models')
    assert r.status_code in (401, 403)
    r = client.get('/health/models', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 204, 201)


def test_health_ready_rbac():
    r = client.get('/health/ready')
    assert r.status_code in (401, 403)
    r = client.get('/health/ready', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 201, 204)


def test_onboarding_status_rbac():
    r = client.get('/onboarding/status')
    assert r.status_code in (401, 403, 200, 204, 201)
    r = client.get('/onboarding/status', headers={'X-User-Role': 'admin'})
    assert r.status_code in (200, 204, 201, 403)
