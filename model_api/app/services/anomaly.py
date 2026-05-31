"""
Anomaly detection for unusual prediction patterns.
"""

import logging
from typing import List, Dict, Any, Optional
from collections import defaultdict
import numpy as np

logger = logging.getLogger(__name__)


class AnomalyDetector:
    """Detect unusual patterns in predictions."""

    def __init__(self, sensitivity: float = 0.05):
        self.sensitivity = sensitivity
        self.baseline_stats = {}

    def learn_baseline(self, reflections: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Learn baseline statistics from historical data."""
        if not reflections:
            return {"error": "No data"}

        features_by_name = defaultdict(list)

        for ref in reflections:
            features = ref.get("features", {})
            for name, value in features.items():
                if isinstance(value, (int, float)):
                    features_by_name[name].append(value)

        stats = {}
        for name, values in features_by_name.items():
            arr = np.array(values)
            stats[name] = {
                "mean": float(np.mean(arr)),
                "std": float(np.std(arr)),
                "min": float(np.min(arr)),
                "max": float(np.max(arr)),
                "median": float(np.median(arr)),
                "p25": float(np.percentile(arr, 25)),
                "p75": float(np.percentile(arr, 75)),
            }

        self.baseline_stats = stats
        return {"features": list(stats.keys()), "samples": len(reflections)}

    def detect_anomalies(
        self, features: Dict[str, Any], method: str = "iqr"
    ) -> List[Dict[str, Any]]:
        """Detect anomalies in features."""
        if not self.baseline_stats:
            return []

        anomalies = []

        for name, value in features.items():
            if name not in self.baseline_stats:
                continue

            if not isinstance(value, (int, float)):
                continue

            stat = self.baseline_stats[name]

            if method == "iqr":
                # IQR method
                iqr = stat["p75"] - stat["p25"]
                lower = stat["p25"] - 1.5 * iqr
                upper = stat["p75"] + 1.5 * iqr

                if value < lower:
                    anomalies.append(
                        {
                            "feature": name,
                            "value": value,
                            "expected_range": [lower, upper],
                            "severity": (
                                "high" if abs(value - lower) > iqr else "medium"
                            ),
                            "type": "too_low",
                        }
                    )
                elif value > upper:
                    anomalies.append(
                        {
                            "feature": name,
                            "value": value,
                            "expected_range": [lower, upper],
                            "severity": (
                                "high" if abs(value - upper) > iqr else "medium"
                            ),
                            "type": "too_high",
                        }
                    )

            elif method == "zscore":
                # Z-score method
                zscore = (value - stat["mean"]) / stat["std"] if stat["std"] > 0 else 0

                if abs(zscore) > 3:
                    anomalies.append(
                        {
                            "feature": name,
                            "value": value,
                            "zscore": zscore,
                            "severity": "high",
                            "type": "outlier",
                        }
                    )
                elif abs(zscore) > 2:
                    anomalies.append(
                        {
                            "feature": name,
                            "value": value,
                            "zscore": zscore,
                            "severity": "medium",
                            "type": "unusual",
                        }
                    )

        return anomalies

    def detect_prediction_drift(
        self,
        recent_predictions: List[Dict[str, Any]],
        baseline_predictions: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """Detect if recent predictions are significantly different."""
        if len(recent_predictions) < 10 or len(baseline_predictions) < 10:
            return {"error": "Insufficient data"}

        # Compare prediction distribution
        recent_classes = [p.get("class") for p in recent_predictions if p.get("class")]
        baseline_classes = [
            p.get("class") for p in baseline_predictions if p.get("class")
        ]

        recent_counts = defaultdict(int)
        baseline_counts = defaultdict(int)

        for c in recent_classes:
            recent_counts[c] += 1
        for c in baseline_classes:
            baseline_counts[c] += 1

        # Calculate distribution shift
        all_classes = set(recent_counts.keys()) | set(baseline_counts.keys())

        total_shift = 0.0
        for cls in all_classes:
            recent_pct = recent_counts.get(cls, 0) / len(recent_classes)
            baseline_pct = baseline_counts.get(cls, 0) / len(baseline_classes)
            total_shift += abs(recent_pct - baseline_pct)

        return {
            "distribution_shift": total_shift / 2,  # Normalize to 0-1
            "status": (
                "normal"
                if total_shift < 0.2
                else "drifting" if total_shift < 0.4 else "significant"
            ),
            "recent_distribution": dict(recent_counts),
            "baseline_distribution": dict(baseline_counts),
        }

    def detect_latency_spike(
        self, latency_history: List[float], window_size: int = 100
    ) -> Optional[Dict[str, Any]]:
        """Detect latency spikes."""
        if len(latency_history) < window_size:
            return None

        recent = latency_history[-window_size:]
        baseline = (
            latency_history[-window_size * 2 : -window_size]
            if len(latency_history) >= window_size * 2
            else latency_history[:-window_size]
        )

        if not baseline:
            return None

        recent_avg = np.mean(recent)
        baseline_avg = np.mean(baseline)
        baseline_std = np.std(baseline)

        if baseline_std == 0:
            return None

        zscore = (recent_avg - baseline_avg) / baseline_std

        if zscore > 3:
            return {
                "type": "latency_spike",
                "recent_avg_ms": recent_avg,
                "baseline_avg_ms": baseline_avg,
                "zscore": zscore,
                "severity": "critical",
            }
        elif zscore > 2:
            return {
                "type": "latency_spike",
                "recent_avg_ms": recent_avg,
                "baseline_avg_ms": baseline_avg,
                "zscore": zscore,
                "severity": "warning",
            }

        return None


def detect_anomalies_in_reflections(reflections: List[Dict]) -> List[Dict]:
    """Detect all types of anomalies in reflection data."""
    detector = AnomalyDetector()

    # Learn baseline
    if len(reflections) >= 100:
        baseline = reflections[:-100]
        detector.learn_baseline(baseline)

    anomalies = []
    recent = reflections[-100:] if len(reflections) >= 100 else reflections

    for ref in recent:
        ref_anomalies = detector.detect_anomalies(ref.get("features", {}))

        if ref_anomalies:
            anomalies.append(
                {
                    "reflection_id": ref.get("id"),
                    "timestamp": ref.get("timestamp"),
                    "anomalies": ref_anomalies,
                }
            )

    return anomalies
