"""Unit tests verifying mathematical invariants of DriftService, MetricsService, and QualityService."""

import unittest

from app.services.drift import AlertService, DriftService, MetricsService, QualityService


class TestDriftMath(unittest.TestCase):
    def test_psi_identical_distributions_is_zero(self):
        dist = [float(i) for i in range(100)]
        psi = DriftService.calculate_population_stability_index(dist, dist)
        self.assertAlmostEqual(psi, 0.0, places=5)

    def test_psi_shifted_distribution_is_significant(self):
        baseline = [float(i) for i in range(100)]
        shifted = [float(i + 80) for i in range(100)]
        psi = DriftService.calculate_population_stability_index(baseline, shifted)
        self.assertGreater(psi, 0.2)
        self.assertEqual(DriftService.classify_drift_severity(psi), "significant")

    def test_psi_handles_out_of_range_negative_values(self):
        baseline = [10.0, 20.0, 30.0, 40.0, 50.0]
        current = [-100.0, -50.0, 10.0, 200.0, 300.0]
        psi = DriftService.calculate_population_stability_index(baseline, current)
        self.assertGreaterEqual(psi, 0.0)

    def test_ks_statistic_invariants(self):
        dist = [1.0, 2.0, 3.0, 4.0, 5.0]
        self.assertEqual(DriftService.calculate_ks_statistic(dist, dist), 0.0)
        disjoint = [10.0, 11.0, 12.0, 13.0, 14.0]
        self.assertEqual(DriftService.calculate_ks_statistic(dist, disjoint), 1.0)

    def test_concept_drift_requires_two_windows(self):
        preds = [{"class": "a"}] * 10
        actuals = [{"class": "a"}] * 10
        res = DriftService.detect_concept_drift(preds, actuals, window_size=10)
        self.assertIn("error", res)

        preds_20 = [{"class": "a"}] * 10 + [{"class": "b"}] * 10
        actuals_20 = [{"class": "a"}] * 20
        res_ok = DriftService.detect_concept_drift(preds_20, actuals_20, window_size=10)
        self.assertEqual(res_ok["historical_accuracy"], 1.0)
        self.assertEqual(res_ok["recent_accuracy"], 0.0)
        self.assertEqual(res_ok["status"], "significant")

    def test_drift_trend_no_zero_division(self):
        history = [{"score": 0.1}] * 7
        self.assertEqual(DriftService.get_drift_trend(history, periods=7), "insufficient_data")

        rising = [{"score": 0.05}] * 7 + [{"score": 0.25}] * 7
        self.assertEqual(DriftService.get_drift_trend(rising, periods=7), "increasing")

    def test_latency_percentiles(self):
        res = MetricsService.calculate_latency_percentiles([10.0, 20.0, 30.0, 40.0, 50.0])
        self.assertEqual(res["p50"], 30.0)
        self.assertGreaterEqual(res["p99"], res["p95"])

    def test_rag_metrics_not_hardcoded(self):
        good = QualityService.evaluate_rag_metrics(
            question="What is the capital of France?",
            contexts=["Paris is the capital of France."],
            answer="The capital of France is Paris.",
            ground_truth="Paris is the capital of France.",
        )
        bad = QualityService.evaluate_rag_metrics(
            question="What is the capital of France?",
            contexts=["Bananas grow on tropical trees."],
            answer="Mars has two moons.",
            ground_truth="Paris is the capital of France.",
        )
        self.assertGreater(good["faithfulness"], bad["faithfulness"])
        self.assertGreater(good["context_recall"], bad["context_recall"])
        self.assertEqual(bad["context_recall"], 0.0)

    def test_alert_severity(self):
        self.assertEqual(AlertService.determine_severity(0.35), "critical")
        self.assertEqual(AlertService.determine_severity(0.22), "warning")
        self.assertEqual(AlertService.determine_severity(0.05), "info")


if __name__ == "__main__":
    unittest.main()
