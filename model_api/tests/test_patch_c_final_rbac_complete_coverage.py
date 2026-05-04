from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_rbac_endpoint_coverage_all_major_endpoints():
    admin_headers = {"X-User-Role": "admin"}

    # 1) Health endpoint
    r = client.get('/health', headers=admin_headers)
    assert r.status_code in (200, 204, 201)

    # 2) Health readiness
    r = client.get('/health/ready', headers=admin_headers)
    assert r.status_code in (200, 204, 201)

    # 3) Data profiling privacy gate
    r = client.get('/data-profile/sample_dataset/privacy', headers=admin_headers)
    assert r.status_code in (200, 401, 403)

    # 4) Data lineage list
    r = client.get('/data-lineage/list', headers=admin_headers)
    assert r.status_code in (200, 204, 201)

    # 5) Audit logs access
    r = client.get('/audit/logs', headers=admin_headers)
    assert r.status_code in (200, 204, 201)

    # 6) Unstructured drift endpoint
    r = client.get('/unstructured-drift/sample_dataset', headers=admin_headers)
    assert r.status_code in (200, 201, 204)

    # 7) Data residency policy
    r = client.get('/data-residency/policy', headers=admin_headers)
    assert r.status_code in (200, 204, 201)
