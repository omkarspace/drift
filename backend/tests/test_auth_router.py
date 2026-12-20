"""
Tests for Auth router (/auth/refresh, /auth/logout).
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_refresh_token():
    response = client.post("/auth/refresh", json={"token": "user_token_123"})
    assert response.status_code == 200
    data = response.json()
    assert data["token"].startswith("user_token_")
    assert data["expiresIn"] == 3600


def test_refresh_invalid_token():
    response = client.post("/auth/refresh", json={"token": "nonexistent"})
    assert response.status_code == 401


def test_logout():
    response = client.post("/auth/logout")
    assert response.status_code == 200
    assert response.json() == {"status": "logged_out"}
