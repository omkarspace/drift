"""
Mirror Reflection distribution, feature attribution, and unstable-features endpoints.
"""

import math
import logging

from fastapi import APIRouter, Depends

from app.config import _feature_reflection_history, metrics_history
from app.database import get_db_connection
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)
router = APIRouter()

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


@router.get("/metrics/reflection-distribution")
async def get_prediction_distribution(
    auth: dict = Depends(verify_api_key_or_token),
):
    try:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            cursor.execute("""
                SELECT prediction, COUNT(*) as cnt
                FROM reflections
                WHERE created_at > NOW() - INTERVAL '24 hours'
                AND prediction IS NOT NULL
                GROUP BY prediction ORDER BY prediction
            """)
            current_rows = cursor.fetchall()
            current_dist = {str(r["prediction"]): r["cnt"] for r in current_rows}

            cursor.execute("""
                SELECT prediction, COUNT(*) as cnt
                FROM reflections
                WHERE created_at < NOW() - INTERVAL '7 days'
                AND prediction IS NOT NULL
                GROUP BY prediction ORDER BY prediction
            """)
            ref_rows = cursor.fetchall()
            ref_dist = {str(r["prediction"]): r["cnt"] for r in ref_rows}

            cursor.close()
            conn.close()

            if current_dist:
                return _compute_distribution_metrics(ref_dist, current_dist)
    except Exception as e:
        logger.error("prediction_distribution_failed: %s", e)

    ref_dist = {"0": 50, "1": 100, "2": 50}
    current_dist = {"0": 45, "1": 85, "2": 70}
    return _compute_distribution_metrics(ref_dist, current_dist)


@router.get("/metrics/feature-attribution")
async def get_feature_attribution(
    auth: dict = Depends(verify_api_key_or_token),
):
    try:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute("""
                SELECT metric_name, value, labels, timestamp
                FROM monitoring_metrics
                WHERE metric_name = 'darpan_feature_reflection'
                AND timestamp > NOW() - INTERVAL '1 hour'
                ORDER BY timestamp DESC LIMIT 20
            """)
            rows = cursor.fetchall()
            cursor.close()
            conn.close()

            if rows:
                feature_drift = {}
                for row in rows:
                    labels = row.get("labels", "")
                    if labels:
                        import json

                        try:
                            label_dict = (
                                json.loads(labels)
                                if isinstance(labels, str)
                                else labels
                            )
                            feature_name = label_dict.get("feature", "unknown")
                            feature_drift[feature_name] = row["value"]
                        except Exception as e:
                            logger.warning(f"Failed to parse metric label: {e}")
                            continue

                if feature_drift:
                    return _build_attribution_response(feature_drift)
    except Exception as e:
        logger.error("feature_attribution_failed: %s", e)

    if metrics_history and metrics_history[-1].get("feature_reflection"):
        return _build_attribution_response(metrics_history[-1]["feature_reflection"])

    sample_reflection = {
        "sepal_length": 0.12,
        "sepal_width": 0.08,
        "petal_length": 0.35,
        "petal_width": 0.28,
    }
    return _build_attribution_response(sample_reflection)


@router.get("/metrics/unstable-features")
async def get_unstable_features(
    auth: dict = Depends(verify_api_key_or_token),
):
    if not _feature_reflection_history:
        return {
            "unstable_features": [],
            "message": "No reflection history available yet",
        }

    all_features = set()
    for h in _feature_reflection_history:
        all_features.update(h.keys())

    unstable = []
    for feature in all_features:
        historical = [h.get(feature, 0) for h in _feature_reflection_history]
        if len(historical) >= 3:
            mean = sum(historical) / len(historical)
            variance = sum((v - mean) ** 2 for v in historical) / len(historical)
            if variance > 0.05:
                unstable.append(
                    {
                        "feature": feature,
                        "variance": round(variance, 4),
                        "mean_reflection": round(mean, 4),
                        "latest_reflection": round(historical[-1], 4),
                        "runs_tracked": len(historical),
                    }
                )

    unstable.sort(key=lambda x: x["variance"], reverse=True)
    return {"unstable_features": unstable, "total_features_tracked": len(all_features)}


# ---------- Helpers ----------


def _compute_distribution_metrics(ref_dist: dict, cur_dist: dict) -> dict:
    all_classes = sorted(set(list(ref_dist.keys()) + list(cur_dist.keys())))

    ref_total = sum(ref_dist.values()) or 1
    cur_total = sum(cur_dist.values()) or 1

    ref_probs = [ref_dist.get(c, 0) / ref_total for c in all_classes]
    cur_probs = [cur_dist.get(c, 0) / cur_total for c in all_classes]

    kl_divergence = 0.0
    for p, q in zip(cur_probs, ref_probs):
        if p > 0 and q > 0:
            kl_divergence += p * math.log(p / q)

    entropy = -sum(p * math.log(p) for p in cur_probs if p > 0)

    cur_counts = [cur_dist.get(c, 0) for c in all_classes]
    non_zero = [c for c in cur_counts if c > 0]
    imbalance_ratio = max(non_zero) / min(non_zero) if non_zero else 1.0

    return {
        "reference_distribution": {c: ref_dist.get(c, 0) for c in all_classes},
        "current_distribution": {c: cur_dist.get(c, 0) for c in all_classes},
        "reference_probabilities": {
            c: round(p, 4) for c, p in zip(all_classes, ref_probs)
        },
        "current_probabilities": {
            c: round(p, 4) for c, p in zip(all_classes, cur_probs)
        },
        "classes": all_classes,
        "kl_divergence": round(kl_divergence, 4),
        "entropy": round(entropy, 4),
        "class_imbalance_ratio": round(imbalance_ratio, 2),
        "total_current": sum(cur_dist.values()),
        "total_reference": sum(ref_dist.values()),
        "imbalance_warning": imbalance_ratio > 5.0,
    }


def _build_attribution_response(feature_reflection: dict) -> dict:
    _feature_reflection_history.append(dict(feature_reflection))
    if len(_feature_reflection_history) > 50:
        _feature_reflection_history.pop(0)

    stability = {}
    for feature in feature_reflection:
        historical = [
            h.get(feature, 0) for h in _feature_reflection_history if feature in h
        ]
        if len(historical) >= 2:
            mean = sum(historical) / len(historical)
            variance = sum((v - mean) ** 2 for v in historical) / len(historical)
            stability[feature] = {
                "variance": round(variance, 4),
                "unstable": variance > 0.05,
                "runs_tracked": len(historical),
            }
        else:
            stability[feature] = {
                "variance": 0.0,
                "unstable": False,
                "runs_tracked": len(historical),
            }

    sorted_features = sorted(
        feature_reflection.items(), key=lambda x: abs(x[1]), reverse=True
    )

    return {
        "feature_reflection": {k: round(v, 4) for k, v in sorted_features},
        "stability": stability,
        "unstable_features": [f for f, s in stability.items() if s["unstable"]],
        "most_reflected": sorted_features[0][0] if sorted_features else None,
        "avg_reflection": (
            round(sum(v for _, v in sorted_features) / len(sorted_features), 4)
            if sorted_features
            else 0.0
        ),
        "reflection_threshold": 0.3,
        "features_above_threshold": [f for f, v in sorted_features if v > 0.3],
    }
