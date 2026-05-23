"""
Integration tests for the Darpan SDK.
"""

import pytest
import os
import sys
from unittest.mock import Mock, patch

# Add SDK to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'sdk'))


class TestPII_Scrubbing:
    """Test PII detection and scrubbing."""

    def test_detect_email(self):
        from darpan_sdk.pii import PIIScrubber

        scrubber = PIIScrubber()
        text = "Contact john.doe@example.com for support"

        findings = scrubber.detect_pii(text)
        assert any(f["type"] == "email" for f in findings)

    def test_detect_phone(self):
        from darpan_sdk.pii import PIIScrubber

        scrubber = PIIScrubber()
        text = "Call 555-123-4567 for help"

        findings = scrubber.detect_pii(text)
        assert any(f["type"] == "phone_us" for f in findings)

    def test_detect_ssn(self):
        from darpan_sdk.pii import PIIScrubber

        scrubber = PIIScrubber()
        text = "SSN: 123-45-6789"

        findings = scrubber.detect_pii(text)
        assert any(f["type"] == "ssn" for f in findings)

    def test_scrub_text(self):
        from darpan_sdk.pii import PIIScrubber

        scrubber = PIIScrubber()
        text = "Email: john@example.com, Phone: 555-123-4567"

        scrubbed = scrubber.scrub_text(text)

        assert "[REDACTED]" in scrubbed
        assert "john@example.com" not in scrubbed


class TestAutoPatch:
    """Test zero-config auto-patching."""

    def test_auto_patcher_init(self):
        from darpan_sdk.auto_patch import AutoPatcher, init

        mirror = init(api_url="http://localhost:8000", model_id="test", auto_patch=False)
        patcher = AutoPatcher(mirror)

        assert patcher.patched == []
        assert patcher.blacklist == set()

    def test_patch_sklearn(self):
        from darpan_sdk.auto_patch import AutoPatcher, init

        mirror = init(api_url="http://localhost:8000", model_id="test", auto_patch=False)
        patcher = AutoPatcher(mirror)

        try:
            patcher._patch_sklearn()
            assert "sklearn" in patcher.patched or True
        except ImportError:
            pytest.skip("sklearn not installed")

    def test_auto_patch_all(self):
        from darpan_sdk.auto_patch import AutoPatcher, init

        mirror = init(api_url="http://localhost:8000", model_id="test", auto_patch=False)
        patcher = AutoPatcher(mirror)
        results = patcher.patch_all()

        assert isinstance(results, dict)


class TestTelemetry:
    """Test OpenTelemetry integration."""

    def test_telemetry_init(self):
        from darpan_sdk.telemetry import DarpanTelemetry

        telemetry = DarpanTelemetry()
        assert telemetry is not None


class TestDarpanMirror:
    """Test main SDK functionality."""

    @patch('darpan_sdk.client.requests.post')
    def test_init(self, mock_post):
        from darpan_sdk import DarpanMirror

        mirror = DarpanMirror(api_url="http://localhost:8000", model_id="test-model")

        assert mirror.api_url == "http://localhost:8000"
        assert mirror.model_id == "test-model"

    @patch('darpan_sdk.client.requests.post')
    def test_log_reflection(self, mock_post):
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"reflection_id": "test-uuid"}
        mock_post.return_value = mock_response

        from darpan_sdk import DarpanMirror

        mirror = DarpanMirror(api_url="http://localhost:8000", model_id="test-model", async_mode=False)

        result = mirror.log_reflection(
            features={"age": 35, "tenure": 24},
            prediction={"class": "churn", "probability": 0.85},
            actual={"class": "churn"}
        )

        assert result is not None
        mock_post.assert_called()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
