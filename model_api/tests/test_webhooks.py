"""
Tests for Webhooks router.
"""

import pytest
from fastapi.testclient import TestClient
from model_api.app.routers.webhooks import router

client = TestClient(router)


def test_create_webhook():
    """Test creating a webhook."""
    response = client.post(
        "/api/v1/webhooks",
        json={
            "name": "Test Webhook",
            "url": "https://example.com/webhook",
            "events": ["drift_detected"],
            "enabled": True
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Test Webhook"
    assert data["url"] == "https://example.com/webhook"
    assert "drift_detected" in data["events"]


def test_list_webhooks():
    """Test listing webhooks."""
    client.post(
        "/api/v1/webhooks",
        json={
            "name": "List Test",
            "url": "https://example.com/test",
            "events": ["alert_triggered"]
        }
    )
    
    response = client.get("/api/v1/webhooks")
    assert response.status_code == 200
    webhooks = response.json()
    assert isinstance(webhooks, list)


def test_invalid_event():
    """Test that invalid events are rejected."""
    response = client.post(
        "/api/v1/webhooks",
        json={
            "name": "Invalid Event",
            "url": "https://example.com/test",
            "events": ["invalid_event"]
        }
    )
    assert response.status_code == 400


def test_toggle_webhook():
    """Test enabling/disabling webhook."""
    # Create webhook first
    create_resp = client.post(
        "/api/v1/webhooks",
        json={
            "name": "Toggle Test",
            "url": "https://example.com/toggle",
            "events": ["drift_detected"]
        }
    )
    webhook_id = create_resp.json()["id"]
    
    # Disable it
    response = client.post(
        f"/api/v1/webhooks/{webhook_id}/toggle?enabled=false"
    )
    assert response.status_code == 200
    
    # Enable it
    response = client.post(
        f"/api/v1/webhooks/{webhook_id}/toggle?enabled=true"
    )
    assert response.status_code == 200


def test_webhook_events():
    """Test webhook events endpoint."""
    response = client.get("/api/v1/webhooks/events")
    assert response.status_code == 200
    data = response.json()
    assert "events" in data
    assert "drift_detected" in data["events"]