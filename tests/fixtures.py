"""
Test fixtures for Darpan tests.
"""

import pytest
import random
from datetime import datetime
from typing import Dict, Any


@pytest.fixture
def sample_model() -> Dict[str, Any]:
    """Sample model data."""
    return {
        "name": "Test Model",
        "type": "Classification",
        "framework": "sklearn",
        "status": "active"
    }


@pytest.fixture
def sample_reflection() -> Dict[str, Any]:
    """Sample reflection data."""
    return {
        "model_id": "test-model",
        "prediction": {
            "class": random.choice(["churn", "no_churn"]),
            "probability": round(random.uniform(0.5, 0.99), 2)
        },
        "features": {
            "age": random.randint(18, 70),
            "tenure": random.randint(1, 60),
            "monthly_charge": round(random.uniform(20, 200), 2)
        },
        "actual": {
            "class": random.choice(["churn", "no_churn"])
        },
        "timestamp": datetime.now().isoformat()
    }


@pytest.fixture
def sample_batch_reflections() -> list[Dict[str, Any]]:
    """Sample batch of reflections."""
    return [
        {
            "model_id": "test-model",
            "prediction": {"class": "churn", "probability": 0.85},
            "features": {"age": 35, "tenure": 24},
            "actual": {"class": "churn"}
        }
        for _ in range(100)
    ]


@pytest.fixture
def sample_alert() -> Dict[str, Any]:
    """Sample alert data."""
    return {
        "model_id": "test-model",
        "type": "drift_detected",
        "severity": "warning",
        "message": "Drift score exceeded threshold"
    }


@pytest.fixture
def api_key_headers() -> Dict[str, str]:
    """Headers with API key."""
    return {
        "Authorization": "Bearer dk_test_key",
        "Content-Type": "application/json"
    }


@pytest.fixture
def authenticated_user() -> Dict[str, Any]:
    """Authenticated user data."""
    return {
        "user_id": "user_123",
        "email": "test@example.com",
        "role": "admin",
        "workspace_id": "default"
    }