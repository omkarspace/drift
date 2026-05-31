from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


def test_remediation_rbac():
    payload = {"model_id": "test-model", "trigger": "drift_threshold", "reason": "test"}
    r = client.post(
        "/remediate/retrain", json=payload, headers={"X-User-Role": "admin"}
    )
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
        "features": [{"name": "f1", "type": "float"}],
    }
    r = client.post("/model/register", json=payload, headers={"X-User-Role": "admin"})
    # Expect 200 or 201 depending on internal state; we require 200/409 path; here we accept 200/409
    assert r.status_code in (200, 201, 409)


def test_data_lineage_rbac_list():
    r = client.get("/data-lineage/list", headers={"X-User-Role": "admin"})
    assert r.status_code in (200, 204, 201)


def test_predict_log_batch_rbac():
    payload = {
        "predictions": [
            {
                "model_id": "test-model",
                "features": {
                    "sepal_length": 5.1,
                    "sepal_width": 3.5,
                    "petal_length": 1.4,
                    "petal_width": 0.2,
                },
                "prediction": 0,
                "confidence": 0.9,
            }
        ]
    }
    r = client.post(
        "/predict/log/batch", json=payload, headers={"X-User-Role": "admin"}
    )
    assert r.status_code in (200, 201, 409)


def test_guardrails_check_rbac():
    r = client.post("/guardrails/check", json={"payload": {"features": [1, 2, 3]}})
    assert r.status_code in (401, 403)
    r = client.post(
        "/guardrails/check",
        json={"payload": {"features": [1, 2, 3]}},
        headers={"X-User-Role": "admin"},
    )
    assert r.status_code in (200, 201, 204)
