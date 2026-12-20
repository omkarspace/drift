"""
Core drift detection, alerting, metrics, and RAG quality business logic.
"""

from __future__ import annotations

import logging
import math
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set

logger = logging.getLogger(__name__)

_STOPWORDS: Set[str] = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from",
    "has", "he", "in", "is", "it", "its", "of", "on", "that", "the",
    "to", "was", "were", "will", "with",
}


def _tokenize(text: str) -> Set[str]:
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    return {t for t in tokens if len(t) > 1 and t not in _STOPWORDS}


class DriftService:
    """Statistical drift detection business logic."""

    @staticmethod
    def calculate_population_stability_index(
        baseline: List[float],
        current: List[float],
        buckets: int = 10,
        epsilon: float = 1e-6,
    ) -> float:
        """
        Calculate Population Stability Index (PSI) between baseline and current distributions.

        Formula: PSI = sum((c_i - b_i) * ln(c_i / b_i))

        Interpretation:
          - PSI < 0.10: No significant drift
          - 0.10 <= PSI < 0.20: Moderate drift (monitor)
          - PSI >= 0.20: Significant drift (action required)
        """
        if not baseline or not current or buckets < 1:
            return 0.0

        min_val = min(baseline)
        max_val = max(baseline)

        if min_val == max_val:
            return 0.0 if all(v == min_val for v in current) else 1.0

        bin_width = (max_val - min_val) / buckets
        baseline_counts = [0] * buckets
        current_counts = [0] * buckets

        for val in baseline:
            idx = max(0, min(int((val - min_val) / bin_width), buckets - 1))
            baseline_counts[idx] += 1

        for val in current:
            idx = max(0, min(int((val - min_val) / bin_width), buckets - 1))
            current_counts[idx] += 1

        n_base = len(baseline)
        n_curr = len(current)

        psi = 0.0
        for b_count, c_count in zip(baseline_counts, current_counts):
            b_pct = max(b_count / n_base, epsilon)
            c_pct = max(c_count / n_curr, epsilon)
            psi += (c_pct - b_pct) * math.log(c_pct / b_pct)

        return max(0.0, round(psi, 6))

    @staticmethod
    def calculate_ks_statistic(
        baseline: List[float], current: List[float]
    ) -> float:
        """
        Calculate the two-sample Kolmogorov-Smirnov (KS) statistic D in [0, 1].
        D = sup_x |F_baseline(x) - F_current(x)|
        """
        if not baseline or not current:
            return 0.0

        s_base = sorted(baseline)
        s_curr = sorted(current)
        n1, n2 = len(s_base), len(s_curr)

        i = j = 0
        max_diff = 0.0
        while i < n1 and j < n2:
            val = min(s_base[i], s_curr[j])
            while i < n1 and s_base[i] == val:
                i += 1
            while j < n2 and s_curr[j] == val:
                j += 1
            diff = abs(i / n1 - j / n2)
            if diff > max_diff:
                max_diff = diff

        return round(max_diff, 6)

    @staticmethod
    def classify_drift_severity(psi: float) -> str:
        """Classify PSI value into standard drift severity buckets."""
        if psi >= 0.20:
            return "significant"
        if psi >= 0.10:
            return "moderate"
        return "stable"

    @staticmethod
    def detect_concept_drift(
        predictions: List[Dict[str, Any]],
        actuals: List[Dict[str, Any]],
        window_size: int = 100,
    ) -> Dict[str, Any]:
        """Detect concept drift by comparing recent vs. historical accuracy windows."""
        n = min(len(predictions), len(actuals))
        if window_size < 1 or n < window_size * 2:
            return {
                "error": "Insufficient data",
                "required_samples": window_size * 2,
                "available_samples": n,
            }

        recent_preds = predictions[-window_size:]
        recent_actuals = actuals[-window_size:]
        hist_preds = predictions[-(window_size * 2) : -window_size]
        hist_actuals = actuals[-(window_size * 2) : -window_size]

        recent_correct = sum(
            1 for p, a in zip(recent_preds, recent_actuals) if p.get("class") == a.get("class")
        )
        historical_correct = sum(
            1 for p, a in zip(hist_preds, hist_actuals) if p.get("class") == a.get("class")
        )

        recent_acc = recent_correct / window_size
        historical_acc = historical_correct / window_size
        drift_score = abs(recent_acc - historical_acc)

        return {
            "recent_accuracy": round(recent_acc, 4),
            "historical_accuracy": round(historical_acc, 4),
            "drift_score": round(drift_score, 4),
            "status": (
                "stable"
                if drift_score < 0.1
                else "drifting" if drift_score < 0.2 else "significant"
            ),
        }

    @staticmethod
    def get_drift_trend(history: List[Dict[str, Any]], periods: int = 7) -> str:
        """Calculate drift score trend comparing recent vs. prior window."""
        if periods < 1 or len(history) < periods * 2:
            return "insufficient_data"

        recent_slice = history[-periods:]
        older_slice = history[-(periods * 2) : -periods]

        recent_avg = sum(float(h["score"]) for h in recent_slice) / len(recent_slice)
        older_avg = sum(float(h["score"]) for h in older_slice) / len(older_slice)
        change = recent_avg - older_avg

        if change > 0.05:
            return "increasing"
        if change < -0.05:
            return "decreasing"
        return "stable"


class AlertService:
    """Alert management business logic."""

    @staticmethod
    def should_create_alert(
        drift_score: float,
        model_id: str,
        recent_alerts: List[Dict[str, Any]],
        threshold: float = 0.1,
        cooldown_seconds: int = 3600,
    ) -> bool:
        """Determine if an alert should be created respecting threshold and cooldown."""
        if drift_score < threshold:
            return False

        now = datetime.now(timezone.utc)
        for alert in recent_alerts:
            if alert.get("model_id") and alert.get("model_id") != model_id:
                continue
            raw_time = alert.get("created_at")
            if not raw_time:
                continue
            alert_time = datetime.fromisoformat(raw_time)
            if alert_time.tzinfo is None:
                alert_time = alert_time.replace(tzinfo=timezone.utc)
            if (now - alert_time).total_seconds() < cooldown_seconds:
                return False

        return True

    @staticmethod
    def determine_severity(drift_score: float) -> str:
        """Determine alert severity based on drift score."""
        if drift_score >= 0.3:
            return "critical"
        if drift_score >= 0.2:
            return "warning"
        return "info"

    @staticmethod
    def generate_alert_message(
        model_name: str, drift_score: float, threshold: float
    ) -> str:
        """Generate human-readable drift alert message."""
        return (
            f"Drift detected for model '{model_name}'. "
            f"Current drift score: {drift_score:.4f} (threshold: {threshold:.4f})."
        )


class MetricsService:
    """Performance and classification metrics service."""

    @staticmethod
    def _percentile(sorted_values: List[float], pct: float) -> float:
        n = len(sorted_values)
        if n == 0:
            return 0.0
        if n == 1:
            return float(sorted_values[0])
        k = (n - 1) * pct
        low = math.floor(k)
        high = math.ceil(k)
        if low == high:
            return float(sorted_values[int(k)])
        return float(sorted_values[low] + (sorted_values[high] - sorted_values[low]) * (k - low))

    @staticmethod
    def calculate_latency_percentiles(latencies: List[float]) -> Dict[str, float]:
        """Calculate linear-interpolated p50, p95, and p99 latencies."""
        if not latencies:
            return {"p50": 0.0, "p95": 0.0, "p99": 0.0}

        sorted_latencies = sorted(latencies)
        return {
            "p50": round(MetricsService._percentile(sorted_latencies, 0.50), 4),
            "p95": round(MetricsService._percentile(sorted_latencies, 0.95), 4),
            "p99": round(MetricsService._percentile(sorted_latencies, 0.99), 4),
        }

    @staticmethod
    def calculate_accuracy(
        predictions: List[Dict[str, Any]], actuals: List[Dict[str, Any]]
    ) -> float:
        """Calculate classification accuracy."""
        if len(predictions) != len(actuals) or not predictions:
            return 0.0
        correct = sum(
            1 for pred, actual in zip(predictions, actuals) if pred.get("class") == actual.get("class")
        )
        return round(correct / len(predictions), 4)

    @staticmethod
    def calculate_precision_recall(
        predictions: List[Dict[str, Any]],
        actuals: List[Dict[str, Any]],
        positive_class: str = "churn",
    ) -> Dict[str, float]:
        """Calculate precision, recall, and F1 score."""
        if not predictions or len(predictions) != len(actuals):
            return {"precision": 0.0, "recall": 0.0, "f1": 0.0}

        tp = fp = fn = 0
        for pred, actual in zip(predictions, actuals):
            pred_pos = pred.get("class") == positive_class
            act_pos = actual.get("class") == positive_class
            if pred_pos and act_pos:
                tp += 1
            elif pred_pos and not act_pos:
                fp += 1
            elif not pred_pos and act_pos:
                fn += 1

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0

        return {
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1": round(f1, 4),
        }


class QualityService:
    """Heuristic lexical RAG evaluation fallback (when LLM-as-judge is disabled)."""

    @staticmethod
    def evaluate_factual_consistency(
        prediction: str, context: str, ground_truth: str = ""
    ) -> float:
        """Estimate faithfulness as fraction of answer content tokens grounded in context."""
        pred_tokens = _tokenize(prediction)
        context_tokens = _tokenize(context)
        if not pred_tokens:
            return 0.0
        overlap = len(pred_tokens & context_tokens)
        return round(min(overlap / len(pred_tokens), 1.0), 4)

    @staticmethod
    def evaluate_answer_relevance(question: str, answer: str) -> float:
        """Estimate relevance as token overlap between question and answer."""
        q_tokens = _tokenize(question)
        a_tokens = _tokenize(answer)
        if not q_tokens or not a_tokens:
            return 0.0
        overlap = len(q_tokens & a_tokens)
        return round(min(overlap / len(q_tokens), 1.0), 4)

    @staticmethod
    def evaluate_rag_metrics(
        question: str,
        contexts: List[str],
        answer: str,
        ground_truth: Optional[str] = None,
    ) -> Dict[str, float]:
        """Compute lexical faithfulness, answer relevance, context precision, and context recall."""
        combined_context = " ".join(contexts)
        faithfulness = QualityService.evaluate_factual_consistency(
            answer, combined_context, ground_truth or ""
        )
        answer_relevance = QualityService.evaluate_answer_relevance(question, answer)

        # Context precision: fraction of retrieved chunks relevant to the question/answer
        target_tokens = _tokenize(question) | _tokenize(answer)
        if contexts and target_tokens:
            relevant_chunks = sum(
                1 for chunk in contexts if len(_tokenize(chunk) & target_tokens) > 0
            )
            context_precision = round(relevant_chunks / len(contexts), 4)
        else:
            context_precision = 0.0

        # Context recall: fraction of ground_truth (or answer) tokens covered by retrieved contexts
        reference_tokens = _tokenize(ground_truth) if ground_truth else _tokenize(answer)
        context_tokens = _tokenize(combined_context)
        context_recall = (
            round(len(reference_tokens & context_tokens) / len(reference_tokens), 4)
            if reference_tokens
            else 0.0
        )

        return {
            "faithfulness": faithfulness,
            "answer_relevance": answer_relevance,
            "context_precision": context_precision,
            "context_recall": context_recall,
        }
