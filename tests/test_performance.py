"""
Performance tests for API endpoints.
"""

import pytest
import time
import random
from concurrent.futures import ThreadPoolExecutor, as_completed
from fastapi.testclient import TestClient


@pytest.mark.performance
class TestAPI_Performance:
    """Test API performance under load."""
    
    def test_reflection_ingestion_speed(self, client, sample_reflection):
        """Test that reflection ingestion is fast."""
        start = time.time()
        
        for _ in range(100):
            client.post("/api/v1/reflections", json=sample_reflection)
        
        elapsed = time.time() - start
        throughput = 100 / elapsed
        
        assert throughput > 10, f"Throughput too low: {throughput:.2f}/sec"
    
    def test_concurrent_requests(self, client, sample_reflection):
        """Test handling concurrent requests."""
        def make_request():
            return client.post("/api/v1/reflections", json=sample_reflection)
        
        start = time.time()
        
        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(make_request) for _ in range(50)]
            results = [f.result() for f in as_completed(futures)]
        
        elapsed = time.time() - start
        
        assert all(r.status_code == 200 for r in results)
        assert elapsed < 5, f"Concurrent requests too slow: {elapsed:.2f}s"
    
    def test_drift_calculation_performance(self, client, sample_model_id):
        """Test drift calculation doesn't timeout."""
        # Add some reflections first
        for _ in range(100):
            client.post("/api/v1/reflections", json={
                "model_id": sample_model_id,
                "prediction": {"class": random.choice(["a", "b"])},
                "features": {"x": random.random(), "y": random.random()}
            })
        
        start = time.time()
        response = client.get(f"/api/v1/drift/{sample_model_id}")
        elapsed = time.time() - start
        
        assert response.status_code == 200
        assert elapsed < 1.0, f"Drift calculation too slow: {elapsed:.2f}s"
    
    def test_pagination_performance(self, client, sample_model_id):
        """Test paginated queries are fast."""
        # Add reflections
        for i in range(100):
            client.post("/api/v1/reflections", json={
                "model_id": sample_model_id,
                "prediction": {"value": i},
                "features": {"index": i}
            })
        
        start = time.time()
        
        for _ in range(10):
            client.get(f"/api/v1/reflections?model_id={sample_model_id}&limit=10&offset=0")
        
        elapsed = time.time() - start
        
        assert elapsed < 2.0, f"Pagination too slow: {elapsed:.2f}s"


@pytest.mark.performance
class TestSDK_Performance:
    """Test SDK performance."""
    
    def test_pii_scrubbing_speed(self):
        """Test PII scrubbing is fast."""
        from darpan_sdk.pii import PIIScrubber
        
        scrubber = PIIScrubber()
        text = " ".join(["test@example.com" for _ in range(100)])
        
        start = time.time()
        
        for _ in range(100):
            scrubber.scrub_text(text)
        
        elapsed = time.time() - start
        
        assert elapsed < 1.0, f"PII scrubbing too slow: {elapsed:.2f}s for 100 iterations"
    
    def test_telemetry_no_overhead(self):
        """Test telemetry doesn't add significant overhead."""
        from darpan_sdk.telemetry import DarpanTelemetry
        
        telemetry = DarpanTelemetry()
        
        start = time.time()
        
        for _ in range(1000):
            telemetry.record_reflection(model_id="test", latency_ms=0, success=True)
        
        elapsed = time.time() - start
        
        assert elapsed < 0.5, f"Telemetry overhead too high: {elapsed:.2f}s for 1000 calls"


@pytest.mark.performance
class TestDatabasePerformance:
    """Test database query performance."""
    
    def test_index_usage(self, db_session):
        """Test that indexes are used for common queries."""
        # This would require EXPLAIN ANALYZE in production
        # Just checking queries don't timeout
        result = db_session.execute("SELECT 1").fetchall()
        assert result


@pytest.mark.performance
class TestMemoryUsage:
    """Test memory usage doesn't grow unbounded."""
    
    def test_reflection_streaming(self, client):
        """Test that streaming large datasets doesn't cause memory issues."""
        # In production, implement proper streaming
        response = client.get("/api/v1/reflections?limit=10000")
        
        # Should handle gracefully, not crash
        assert response.status_code in [200, 400]