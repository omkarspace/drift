"""
Example CI/CD Regression Gate using Darpan's evaluation & drift math.

Run locally or in GitHub Actions:
    PYTHONPATH=backend python -m unittest tests/test_eval_gate_example.py -v
"""

import unittest

from app.services.drift import DriftService, QualityService


class TestDarpanEvalGate(unittest.TestCase):
    """Fail CI builds when model drift or RAG quality regresses past thresholds."""

    def test_no_significant_feature_drift(self):
        baseline = [20.0 + (i % 50) for i in range(200)]
        candidate = [21.0 + (i % 50) for i in range(200)]
        psi = DriftService.calculate_population_stability_index(baseline, candidate)
        self.assertLess(
            psi,
            0.20,
            f"Feature drift gate failed: PSI={psi:.4f} >= 0.20 threshold",
        )

    def test_rag_faithfulness_and_recall_gate(self):
        scores = QualityService.evaluate_rag_metrics(
            question="How does Darpan detect data drift?",
            contexts=[
                "Darpan detects data drift using Population Stability Index (PSI) "
                "and the two-sample Kolmogorov-Smirnov test."
            ],
            answer=(
                "Darpan detects data drift with Population Stability Index (PSI) "
                "and the Kolmogorov-Smirnov test."
            ),
            ground_truth="Darpan uses PSI and the Kolmogorov-Smirnov test to detect data drift.",
        )
        self.assertGreaterEqual(scores["faithfulness"], 0.70)
        self.assertGreaterEqual(scores["context_recall"], 0.70)


if __name__ == "__main__":
    unittest.main()
