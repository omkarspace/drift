"""
Locust Load Testing for ML Model API
Run with: locust -f tests/load/locustfile.py --host=http://localhost:8000
"""

import random
import json
from locust import HttpUser, task, between, events
from locust.runners import MasterRunner, WorkerRunner


# Test configuration
API_BASE_URL = "http://localhost:8000"
TEST_API_KEY = "test_api_key_123"


class MLModelUser(HttpUser):
    """
    Simulates a typical user making predictions and checking status.
    """
    wait_time = between(1, 3)
    
    def on_start(self):
        """Called when a simulated user starts."""
        self.headers = {
            "Content-Type": "application/json",
            "X-API-Key": TEST_API_KEY
        }
        
        # Store prediction IDs for feedback
        self.prediction_ids = []
    
    @task(10)
    def make_prediction(self):
        """Make a prediction (most common action)"""
        # Generate random Iris data
        payload = {
            "sepal_length": round(random.uniform(4.0, 8.0), 1),
            "sepal_width": round(random.uniform(2.0, 4.5), 1),
            "petal_length": round(random.uniform(1.0, 7.0), 1),
            "petal_weight": round(random.uniform(0.1, 2.5), 1)
        }
        
        with self.client.post(
            "/predict",
            json=payload,
            headers=self.headers,
            catch_response=True
        ) as response:
            if response.status_code == 200:
                try:
                    data = response.json()
                    if "prediction_id" in data:
                        self.prediction_ids.append(data["prediction_id"])
                    response.success()
                except json.JSONDecodeError:
                    response.failure("Invalid JSON response")
            elif response.status_code == 429:
                response.failure("Rate limited")
            else:
                response.failure(f"Got status {response.status_code}")
    
    @task(3)
    def get_health(self):
        """Check health status"""
        with self.client.get("/health", catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Health check failed: {response.status_code}")
    
    @task(2)
    def get_model_info(self):
        """Get model information"""
        with self.client.get("/model/info", headers=self.headers, catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Model info failed: {response.status_code}")
    
    @task(1)
    def submit_feedback(self):
        """Submit feedback for a prediction (less common)"""
        if not self.prediction_ids:
            return
        
        prediction_id = random.choice(self.prediction_ids)
        payload = {
            "prediction_id": prediction_id,
            "actual": random.randint(0, 2)
        }
        
        with self.client.post(
            "/feedback",
            json=payload,
            headers=self.headers,
            catch_response=True
        ) as response:
            if response.status_code in [200, 404]:  # 404 if prediction not found
                response.success()
            else:
                response.failure(f"Feedback failed: {response.status_code}")
    
    @task(1)
    def get_prometheus_metrics(self):
        """Get Prometheus metrics"""
        with self.client.get("/metrics", catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Metrics failed: {response.status_code}")


class APIKeyUser(HttpUser):
    """
    Simulates API key management operations (less frequent).
    """
    wait_time = between(5, 15)
    
    def on_start(self):
        self.headers = {
            "Content-Type": "application/json",
            "Authorization": "Bearer test_admin_token"
        }
    
    @task(1)
    def create_api_key(self):
        """Create a new API key"""
        payload = {
            "name": f"test_key_{random.randint(1000, 9999)}",
            "scopes": ["predict", "feedback"],
            "rate_limit": 1000,
            "expires_in_days": 30
        }
        
        with self.client.post(
            "/api-keys",
            json=payload,
            headers=self.headers,
            catch_response=True
        ) as response:
            if response.status_code in [200, 201]:
                response.success()
            else:
                response.failure(f"API key creation failed: {response.status_code}")


class MonitoringUser(HttpUser):
    """
    Simulates monitoring/dashboard access.
    """
    wait_time = between(10, 30)
    
    @task(1)
    def check_dashboard_metrics(self):
        """Check various dashboard metrics"""
        endpoints = [
            "/health",
            "/metrics",
            "/model/info"
        ]
        
        endpoint = random.choice(endpoints)
        with self.client.get(endpoint, catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Dashboard check failed: {response.status_code}")


# Custom event handlers for reporting
@events.test_start.add_listener
def on_test_start(environment, **kwargs):
    """Called when test starts."""
    print(f"Load test starting with {environment.runner.user_count if hasattr(environment.runner, 'user_count') else '?'} users")


@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    """Called when test stops."""
    print("Load test completed")
    if hasattr(environment.stats, 'total'):
        print(f"Total requests: {environment.stats.total.num_requests}")
        print(f"Total failures: {environment.stats.total.num_failures}")
        print(f"Average response time: {environment.stats.total.avg_response_time}ms")


# Configuration for distributed testing
@events.init_command_line_parser.add_listener
def add_custom_arguments(parser):
    """Add custom command-line arguments."""
    parser.add_argument("--api-key", type=str, default=TEST_API_KEY, help="API key for testing")
    parser.add_argument("--baseline", type=bool, default=False, help="Run baseline performance test")
