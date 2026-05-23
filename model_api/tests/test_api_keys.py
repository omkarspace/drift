"""
Tests for API Keys router.
"""

import pytest
from fastapi.testclient import TestClient
from model_api.app.routers.api_keys import router

client = TestClient(router)


def test_create_api_key():
    """Test creating a new API key."""
    response = client.post(
        "/api/v1/api-keys",
        json={
            "name": "Test Key",
            "scopes": ["read:all"],
            "expires_days": 30
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "api_key" in data
    assert data["name"] == "Test Key"
    assert data["api_key"].startswith("dk_")


def test_list_api_keys():
    """Test listing API keys."""
    # First create a key
    client.post(
        "/api/v1/api-keys",
        json={"name": "List Test Key", "scopes": ["read:models"]}
    )
    
    response = client.get("/api/v1/api-keys")
    assert response.status_code == 200
    keys = response.json()
    assert isinstance(keys, list)


def test_api_key_prefix():
    """Test that API key prefix is correct."""
    response = client.post(
        "/api/v1/api-keys",
        json={"name": "Prefix Test", "scopes": ["read:all"]}
    )
    data = response.json()
    assert data["key_prefix"].endswith("...")


def test_scopes_endpoint():
    """Test getting available scopes."""
    response = client.get("/api/v1/api-keys/scopes")
    assert response.status_code == 200
    scopes = response.json()
    assert "scopes" in scopes
    assert "read:models" in scopes["scopes"]
    assert "admin:*" in scopes["scopes"]