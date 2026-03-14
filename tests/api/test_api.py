"""
Unit and Integration Tests for Model API
"""

import pytest
from fastapi.testclient import TestClient
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'model_api'))

from app.main import app, PredictRequest, FeedbackRequest


client = TestClient(app)


# ========================
# Unit Tests
# ========================

class TestPredictRequest:
    """Test Pydantic validation for prediction requests"""
    
    def test_valid_prediction_request(self):
        """Test valid prediction request"""
        request = PredictRequest(
            sepal_length=5.1,
            sepal_width=3.5,
            petal_length=1.4,
            petal_width=0.2
        )
        assert request.sepal_length == 5.1
        assert request.sepal_width == 3.5
        assert request.petal_length == 1.4
        assert request.petal_width == 0.2
    
    def test_prediction_request_invalid_range(self):
        """Test prediction request with invalid range"""
        with pytest.raises(ValueError):
            PredictRequest(
                sepal_length=-5.1,  # Negative value
                sepal_width=3.5,
                petal_length=1.4,
                petal_width=0.2
            )
    
    def test_prediction_request_out_of_bounds(self):
        """Test prediction request with out of bounds values"""
        with pytest.raises(ValueError):
            PredictRequest(
                sepal_length=100,  # Way out of range
                sepal_width=3.5,
                petal_length=1.4,
                petal_width=0.2
            )


class TestFeedbackRequest:
    """Test Pydantic validation for feedback requests"""
    
    def test_valid_feedback_request(self):
        """Test valid feedback request"""
        request = FeedbackRequest(
            prediction_id="test-uuid-123",
            actual=0
        )
        assert request.prediction_id == "test-uuid-123"
        assert request.actual == 0
    
    def test_feedback_invalid_class(self):
        """Test feedback with invalid class"""
        with pytest.raises(ValueError):
            FeedbackRequest(
                prediction_id="test-uuid-123",
                actual=5  # Invalid class (must be 0, 1, or 2)
            )


# ========================
# Integration Tests
# ========================

class TestHealthEndpoint:
    """Test health check endpoints"""
    
    def test_health_endpoint(self):
        """Test /health endpoint returns 200"""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "version" in data
        assert "model_loaded" in data
    
    def test_ready_endpoint(self):
        """Test /health/ready endpoint"""
        response = client.get("/health/ready")
        assert response.status_code in [200, 503]


class TestModelInfoEndpoint:
    """Test model info endpoint"""
    
    def test_model_info(self):
        """Test /model/info endpoint"""
        response = client.get("/model/info")
        assert response.status_code == 200
        data = response.json()
        assert "model_type" in data
        assert "model_version" in data
        assert "features" in data
        assert "classes" in data


class TestPredictionEndpoint:
    """Test prediction endpoint"""
    
    def test_predict_valid(self):
        """Test valid prediction"""
        response = client.post("/predict", json={
            "sepal_length": 5.1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2
        })
        assert response.status_code == 200
        data = response.json()
        assert "prediction_id" in data
        assert "prediction" in data
        assert data["prediction"] in [0, 1, 2]
    
    def test_predict_invalid(self):
        """Test prediction with invalid data"""
        response = client.post("/predict", json={
            "sepal_length": -5.1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2
        })
        assert response.status_code == 422
    
    def test_predict_missing_field(self):
        """Test prediction with missing field"""
        response = client.post("/predict", json={
            "sepal_length": 5.1,
            "sepal_width": 3.5
            # Missing petal_length and petal_width
        })
        assert response.status_code == 422


class TestMetricsEndpoint:
    """Test metrics endpoint"""
    
    def test_metrics_endpoint(self):
        """Test /metrics endpoint returns Prometheus format"""
        response = client.get("/metrics")
        assert response.status_code == 200
        assert "text/plain" in response.headers["content-type"]


# ========================
# Performance Tests
# ========================

class TestPerformance:
    """Performance tests"""
    
    def test_prediction_latency(self):
        """Test prediction latency is acceptable"""
        import time
        
        start = time.time()
        response = client.post("/predict", json={
            "sepal_length": 5.1,
            "sepal_width": 3.5,
            "petal_length": 1.4,
            "petal_width": 0.2
        })
        latency = time.time() - start
        
        assert response.status_code == 200
        assert latency < 1.0  # Should be under 1 second


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
