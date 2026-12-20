"""
Integration tests for API endpoints.
"""

import pytest
from fastapi.testclient import TestClient
from model_api.app.main import app

client = TestClient(app)


@pytest.mark.integration
class TestModelsAPI:
    """Test models endpoints."""

    def test_create_model(self):
        """Test creating a model."""
        response = client.post(
            "/api/v1/models",
            json={
                "name": "Test Model",
                "type": "Classification",
                "framework": "sklearn",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Test Model"
        assert "id" in data

    def test_list_models(self):
        """Test listing models."""
        response = client.get("/api/v1/models")
        assert response.status_code == 200
        assert "models" in response.json()

    def test_get_model(self):
        """Test getting a model."""
        # Create first
        create_resp = client.post(
            "/api/v1/models",
            json={"name": "Get Test", "type": "Regression", "framework": "pytorch"},
        )
        model_id = create_resp.json()["id"]

        # Get
        response = client.get(f"/api/v1/models/{model_id}")
        assert response.status_code == 200

    def test_update_model(self):
        """Test updating a model."""
        create_resp = client.post(
            "/api/v1/models",
            json={
                "name": "Update Test",
                "type": "Classification",
                "framework": "sklearn",
            },
        )
        model_id = create_resp.json()["id"]

        response = client.put(
            f"/api/v1/models/{model_id}", json={"name": "Updated Name"}
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Updated Name"

    def test_delete_model(self):
        """Test deleting a model."""
        create_resp = client.post(
            "/api/v1/models",
            json={
                "name": "Delete Test",
                "type": "Classification",
                "framework": "sklearn",
            },
        )
        model_id = create_resp.json()["id"]

        response = client.delete(f"/api/v1/models/{model_id}")
        assert response.status_code == 200


@pytest.mark.integration
class TestReflectionsAPI:
    """Test reflections endpoints."""

    def test_log_reflection(self):
        """Test logging a reflection."""
        response = client.post(
            "/api/v1/reflections",
            json={
                "model_id": "test-model",
                "prediction": {"class": "churn", "probability": 0.85},
                "features": {"age": 35},
                "actual": {"class": "churn"},
            },
        )
        assert response.status_code == 200

    def test_get_reflections(self):
        """Test getting reflections."""
        response = client.get("/api/v1/reflections?model_id=test-model&limit=10")
        assert response.status_code == 200
        assert "reflections" in response.json()

    def test_batch_reflections(self):
        """Test batch logging."""
        response = client.post(
            "/api/v1/reflections/batch",
            json={
                "reflections": [
                    {"model_id": "test", "prediction": {"class": "a"}, "features": {}},
                    {"model_id": "test", "prediction": {"class": "b"}, "features": {}},
                ]
            },
        )
        assert response.status_code == 200


@pytest.mark.integration
class TestDriftAPI:
    """Test drift endpoints."""

    def test_get_drift(self):
        """Test getting drift score."""
        response = client.get("/api/v1/drift/test-model")
        assert response.status_code == 200
        data = response.json()
        assert "drift_score" in data

    def test_get_drift_history(self):
        """Test getting drift history."""
        response = client.get("/api/v1/drift/test-model/history?days=7")
        assert response.status_code == 200


@pytest.mark.integration
class TestAlertsAPI:
    """Test alerts endpoints."""

    def test_create_alert(self):
        """Test creating an alert."""
        response = client.post(
            "/api/v1/alerts",
            json={
                "model_id": "test-model",
                "type": "drift_detected",
                "severity": "warning",
                "message": "Test alert",
            },
        )
        assert response.status_code == 200

    def test_list_alerts(self):
        """Test listing alerts."""
        response = client.get("/api/v1/alerts")
        assert response.status_code == 200

    def test_acknowledge_alert(self):
        """Test acknowledging an alert."""
        # Create alert
        create_resp = client.post(
            "/api/v1/alerts",
            json={
                "model_id": "test",
                "type": "drift_detected",
                "severity": "info",
                "message": "Test",
            },
        )
        alert_id = create_resp.json()["id"]

        # Acknowledge
        response = client.post(f"/api/v1/alerts/{alert_id}/acknowledge")
        assert response.status_code == 200


@pytest.mark.integration
class TestHealthAPI:
    """Test health endpoints."""

    def test_system_health(self):
        """Test system health."""
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        assert "overall_status" in response.json()

    def test_model_health(self):
        """Test model health."""
        response = client.get("/api/v1/health/models/test-model")
        assert response.status_code == 200

    def test_readiness(self):
        """Test readiness probe."""
        response = client.get("/api/v1/health/ready")
        assert response.status_code == 200

    def test_liveness(self):
        """Test liveness probe."""
        response = client.get("/api/v1/health/live")
        assert response.status_code == 200


@pytest.mark.integration
class TestAPIKeysAPI:
    """Test API keys endpoints."""

    def test_create_api_key(self):
        """Test creating API key."""
        response = client.post(
            "/api/v1/api-keys", json={"name": "Test Key", "scopes": ["read:all"]}
        )
        assert response.status_code == 200
        assert "api_key" in response.json()

    def test_list_api_keys(self):
        """Test listing API keys."""
        response = client.get("/api/v1/api-keys")
        assert response.status_code == 200


@pytest.mark.integration
class TestWebhooksAPI:
    """Test webhooks endpoints."""

    def test_create_webhook(self):
        """Test creating webhook."""
        response = client.post(
            "/api/v1/webhooks",
            json={
                "name": "Test Webhook",
                "url": "https://example.com/webhook",
                "events": ["drift_detected"],
            },
        )
        assert response.status_code == 200

    def test_list_webhooks(self):
        """Test listing webhooks."""
        response = client.get("/api/v1/webhooks")
        assert response.status_code == 200


@pytest.mark.integration
class TestAuditAPI:
    """Test audit log endpoints."""

    def test_query_audit(self):
        """Test querying audit log."""
        response = client.get("/api/v1/audit")
        assert response.status_code == 200

    def test_get_audit_stats(self):
        """Test getting audit statistics."""
        response = client.get("/api/v1/audit/stats?days=30")
        assert response.status_code == 200


@pytest.mark.integration
class TestMetricsAPI:
    """Test metrics endpoints."""

    def test_prometheus_metrics(self):
        """Test Prometheus metrics."""
        response = client.get("/api/v1/metrics")
        assert response.status_code == 200
        assert "text/plain" in response.headers["content-type"]

    def test_json_metrics(self):
        """Test JSON metrics."""
        response = client.get("/api/v1/metrics/json")
        assert response.status_code == 200


@pytest.mark.integration
class TestNotificationsAPI:
    """Test notifications endpoints."""

    def test_list_notifications(self):
        """Test listing notifications."""
        response = client.get("/api/v1/notifications")
        assert response.status_code == 200

    def test_unread_count(self):
        """Test unread count."""
        response = client.get("/api/v1/notifications/unread-count")
        assert response.status_code == 200
