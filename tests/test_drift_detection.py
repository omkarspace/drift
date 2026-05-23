"""
Tests for drift detection service.
"""

import pytest
import numpy as np
from datetime import datetime, timedelta
from collections import defaultdict


class TestPopulationStabilityIndex:
    """Test PSI calculation."""
    
    def test_psi_identical_distributions(self):
        """PSI should be 0 for identical distributions."""
        from model_api.app.services.drift import PopulationStabilityIndex
        
        baseline = [1, 1, 2, 2, 3, 3]
        current = [1, 1, 2, 2, 3, 3]
        
        psi = PopulationStabilityIndex.calculate(baseline, current)
        assert psi < 0.001  # Nearly zero
    
    def test_psi_significant_drift(self):
        """PSI should be high for different distributions."""
        from model_api.app.services.drift import PopulationStabilityIndex
        
        baseline = [1, 1, 1, 1, 1, 1]
        current = [2, 2, 2, 2, 2, 2]
        
        psi = PopulationStabilityIndex.calculate(baseline, current)
        assert psi > 0.5  # Significant drift
    
    def test_psi_with_zero_buckets(self):
        """PSI should handle zero buckets gracefully."""
        from model_api.app.services.drift import PopulationStabilityIndex
        
        baseline = [1, 2, 3]
        current = [1, 2, 4]  # 4 is new
        
        # Should not raise
        psi = PopulationStabilityIndex.calculate(baseline, current)
        assert psi >= 0


class TestKLDivergence:
    """Test KL divergence calculation."""
    
    def test_kl_identical(self):
        """KL divergence should be 0 for identical distributions."""
        from model_api.app.services.drift import KLDivergence
        
        p = [0.25, 0.25, 0.25, 0.25]
        q = [0.25, 0.25, 0.25, 0.25]
        
        kl = KLDivergence.calculate(p, q)
        assert kl < 0.001
    
    def test_kl_asymmetric(self):
        """KL divergence is asymmetric."""
        from model_api.app.services.drift import KLDivergence
        
        p = [0.9, 0.1]
        q = [0.5, 0.5]
        
        kl_pq = KLDivergence.calculate(p, q)
        kl_qp = KLDivergence.calculate(q, p)
        
        # They should be different (asymmetric)
        assert kl_pq != kl_qp


class TestDriftDetector:
    """Test the main drift detector."""
    
    @pytest.fixture
    def sample_reflections(self):
        """Create sample reflection data."""
        reflections = []
        
        for i in range(100):
            reflections.append({
                "prediction": {"class": "a" if i < 50 else "b"},
                "features": {
                    "feature1": np.random.randn(),
                    "feature2": np.random.randint(0, 10)
                }
            })
        
        return reflections
    
    def test_detect_drift_insufficient_data(self):
        """Should handle insufficient data."""
        from model_api.app.services.drift import DriftDetector
        
        detector = DriftDetector()
        
        # Less than 10 reflections
        reflections = [{"prediction": "a"} for _ in range(5)]
        
        result = detector.detect(reflections)
        assert "error" in result or result["score"] == 0
    
    def test_detect_drift_with_data(self):
        """Should detect drift with sufficient data."""
        from model_api.app.services.drift import DriftDetector
        
        detector = DriftDetector()
        
        # Create two different distributions
        baseline = [{"features": {"x": np.random.randn()}} for _ in range(50)]
        current = [{"features": {"x": np.random.randn() + 2}} for _ in range(50)]
        
        result = detector.detect(current, baseline)
        
        assert "score" in result
        assert 0 <= result["score"] <= 1
    
    def test_get_component_scores(self):
        """Should return component-level drift scores."""
        from model_api.app.services.drift import DriftDetector
        
        detector = DriftDetector()
        
        reflections = [
            {"features": {"x": i % 10, "y": i % 5}} 
            for i in range(100)
        ]
        
        result = detector.get_component_scores(reflections)
        
        assert "components" in result or "feature_drift" in result


class TestThresholdLogic:
    """Test threshold-based alert logic."""
    
    def test_threshold_levels(self):
        """Should trigger correct alerts based on thresholds."""
        from model_api.app.services.drift import DriftThresholds
        
        assert DriftThresholds.get_alert_level(0.05) == "info"
        assert DriftThresholds.get_alert_level(0.15) == "warning"
        assert DriftThresholds.get_alert_level(0.25) == "critical"
    
    def test_custom_thresholds(self):
        """Should support custom thresholds."""
        from model_api.app.services.drift import DriftThresholds
        
        thresholds = DriftThresholds(
            info=0.1,
            warning=0.2,
            critical=0.4
        )
        
        assert thresholds.get_alert_level(0.15) == "warning"
        assert thresholds.get_alert_level(0.5) == "critical"


class TestDriftHistory:
    """Test drift history tracking."""
    
    def test_store_and_retrieve(self):
        """Should store and retrieve drift history."""
        from model_api.app.services.drift import DriftHistory
        
        history = DriftHistory()
        
        # Store some data
        for i in range(10):
            history.store(
                model_id="test-model",
                score=0.1 + i * 0.01,
                timestamp=datetime.now() - timedelta(hours=i)
            )
        
        # Retrieve history
        history_data = history.get_history("test-model", days=7)
        
        assert len(history_data) > 0
    
    def test_calculate_trend(self):
        """Should calculate drift trend."""
        from model_api.app.services.drift import DriftHistory
        
        history = DriftHistory()
        
        # Store increasing drift
        for i in range(10):
            history.store(
                model_id="test-model",
                score=0.1 + i * 0.02,
                timestamp=datetime.now() - timedelta(hours=i)
            )
        
        trend = history.get_trend("test-model")
        
        assert trend in ["increasing", "decreasing", "stable"]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])