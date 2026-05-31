"""
Integration tests for the Evaluation API endpoints.

Tests the evaluation router, datasets CRUD, metrics retrieval.
"""

import pytest
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))


class TestEvalAPI:
    """Test /api/v1/evaluation endpoints using FastAPI TestClient."""

    @pytest.fixture(autouse=True)
    def setup(self):
        from model_api.app.main import app
        from starlette.testclient import TestClient

        client = TestClient(app, headers={
            "X-User-Role": "admin",
        })
        self.client = client

    @pytest.mark.integration
    def test_run_evaluation(self):
        payload = {
            "evaluator": "faithfulness",
            "input": "What is Python?",
            "output": "Python is a programming language.",
            "expected_context": ["Python is a programming language created by Guido van Rossum."],
        }
        resp = self.client.post("/api/v1/evaluation/run", json=payload)
        assert resp.status_code in (200, 503)
        if resp.status_code == 200:
            data = resp.json()
            assert "score" in data
            assert "passed" in data

    @pytest.mark.integration
    def test_run_evaluation_default_threshold(self):
        payload = {
            "evaluator": "faithfulness",
            "input": "Test",
            "output": "Test answer",
            "expected_context": ["Some context."],
        }
        resp = self.client.post("/api/v1/evaluation/run", json=payload)
        assert resp.status_code in (200, 503)

    @pytest.mark.integration
    def test_run_nonexistent_evaluator(self):
        payload = {
            "evaluator": "nonexistent_evaluator",
            "input": "Test",
            "output": "Test",
        }
        resp = self.client.post("/api/v1/evaluation/run", json=payload)
        assert resp.status_code == 400

    @pytest.mark.integration
    def test_run_missing_field(self):
        resp = self.client.post("/api/v1/evaluation/run", json={})
        assert resp.status_code == 422

    @pytest.mark.integration
    def test_get_metrics(self):
        resp = self.client.get("/api/v1/evaluation/metrics")
        assert resp.status_code in (200, 503)
        if resp.status_code == 200:
            data = resp.json()
            assert "total_runs" in data

    @pytest.mark.integration
    def test_add_dataset_item(self):
        payload = {
            "name": "test-dataset",
            "items": [
                {
                    "input": "What is Python?",
                    "output": "Python is a language.",
                    "expected_context": ["Python docs"],
                }
            ],
        }
        resp = self.client.post("/api/v1/evaluation/datasets", json=payload)
        assert resp.status_code in (200, 201, 503)

    @pytest.mark.integration
    def test_list_datasets(self):
        resp = self.client.get("/api/v1/evaluation/datasets")
        assert resp.status_code in (200, 503)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, list)

    @pytest.mark.integration
    def test_get_dataset_not_found(self):
        resp = self.client.get("/api/v1/evaluation/datasets/nonexistent")
        assert resp.status_code == 404

    @pytest.mark.integration
    def test_delete_dataset_not_found(self):
        resp = self.client.delete("/api/v1/evaluation/datasets/nonexistent")
        assert resp.status_code == 404


class TestEvalAPIAuth:
    """Test auth enforcement on eval endpoints."""

    @pytest.mark.integration
    def test_no_auth_header(self):
        from model_api.app.main import app
        from starlette.testclient import TestClient

        client = TestClient(app)
        resp = client.post("/api/v1/evaluation/run", json={
            "evaluator": "faithfulness", "input": "Hi", "output": "Hello",
        })
        assert resp.status_code == 403

    @pytest.mark.integration
    def test_viewer_role(self):
        from model_api.app.main import app
        from starlette.testclient import TestClient

        client = TestClient(app, headers={"X-User-Role": "viewer"})
        resp = client.post("/api/v1/evaluation/run", json={
            "evaluator": "faithfulness", "input": "Hi", "output": "Hello",
        })
        assert resp.status_code == 403
