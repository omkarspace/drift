"""
Recommendations Engine for Darpan (दर्पण) Platform.

Rule-based engine that maps monitoring events to actionable reflections and recommendations.
Called after every monitoring loop and after every alert is created.
"""

import logging
import asyncio
from dataclasses import dataclass
from typing import Optional, List, Dict, Any
from datetime import datetime

from app.orchestrator import orchestrator

logger = logging.getLogger(__name__)


@dataclass
class ReflectionResult:
    """Mirror Reflection result from Darpan monitoring."""

    overall_reflection_score: float
    feature_reflection: Dict[str, float]
    reflection_shift: float
    data_reflection: float
    computed_at: datetime


@dataclass
class Alert:
    """Alert object for recommendation context."""

    id: int
    alert_name: str
    severity: str
    message: str
    metric_name: Optional[str]
    metric_value: Optional[float]
    threshold: Optional[float]
    status: str
    fired_at: datetime


@dataclass
class Recommendation:
    """Actionable recommendation for the user."""

    priority: str  # "critical", "high", "medium", "low"
    category: (
        str  # "retrain", "investigate", "data_pipeline", "model_config", "monitor"
    )
    title: str
    description: str
    evidence: Dict[str, Any]
    action_items: List[str]
    estimated_impact: Optional[str] = None
    docs_link: Optional[str] = None


class RecommendationEngine:
    """
    Rule-based engine that maps monitoring events to actionable recommendations.
    """

    def __init__(self):
        self.health_weights = {
            "reflection": 0.4,
            "accuracy": 0.4,
            "alerts": 0.2,
        }

    def get_recommendations(
        self,
        model_id: str,
        reflection_result: Optional[ReflectionResult],
        accuracy: Optional[float],
        alert: Optional[Alert] = None,
    ) -> List[Recommendation]:
        """
        Returns a prioritized list of Recommendation objects and triggers autonomous remediation if critical.
        """
        recommendations = []

        if reflection_result:
            recommendations.extend(
                self._analyze_reflection(model_id, reflection_result, accuracy)
            )

        if alert:
            recommendations.extend(self._analyze_alert(model_id, alert))

        if accuracy is not None:
            recommendations.extend(
                self._analyze_accuracy(model_id, accuracy, reflection_result)
            )

        # --- AUTONOMOUS ORCHESTRATION ---
        # Compute health score to see if we should trigger ARO
        health = self.compute_health_score(
            model_id,
            reflection_score=(
                reflection_result.overall_reflection_score
                if reflection_result
                else None
            ),
            accuracy=accuracy,
            active_alerts=1 if alert else 0,
        )

        if health["score"] < 40:
            # Trigger ARO (non-blocking)
            asyncio.create_task(
                orchestrator.trigger_remediation(
                    model_id=model_id,
                    reason=health["status"],
                    metadata={
                        "health_score": health["score"],
                        "recommendations": len(recommendations),
                    },
                )
            )
        # -------------------------------

        recommendations.sort(key=self._priority_score, reverse=True)
        return recommendations[:10]

    def _analyze_reflection(
        self,
        model_id: str,
        reflection_result: ReflectionResult,
        accuracy: Optional[float],
    ) -> List[Recommendation]:
        """Analyze reflection results and generate recommendations."""
        recommendations = []
        reflection_score = reflection_result.overall_reflection_score
        feature_reflection = reflection_result.feature_reflection

        if reflection_score > 0.5 and accuracy and accuracy < 0.9:
            recommendations.append(
                Recommendation(
                    priority="critical",
                    category="retrain",
                    title="Immediate retraining recommended",
                    description=f"Reflection score {reflection_score:.2f} exceeds 0.5 with accuracy drop detected. Model needs retraining.",
                    evidence={
                        "reflection_score": reflection_score,
                        "accuracy": accuracy,
                        "threshold": 0.5,
                    },
                    action_items=[
                        "Collect fresh training data from recent time period",
                        "Focus on features with highest reflection shift: "
                        + ", ".join(
                            sorted(
                                feature_reflection.items(),
                                key=lambda x: x[1],
                                reverse=True,
                            )[:3]
                        ),
                        "Retrain model with combined historical + new data",
                        "Validate on holdout set before deployment",
                    ],
                    estimated_impact="May restore accuracy by ~4-8%",
                    docs_link="/docs/retraining",
                )
            )

        elif reflection_score > 0.3 and reflection_score <= 0.5:
            recommendations.append(
                Recommendation(
                    priority="high",
                    category="retrain",
                    title="Schedule retraining within 1 week",
                    description=f"Moderate reflection shift detected (score: {reflection_score:.2f}). Schedule retraining to prevent degradation.",
                    evidence={
                        "reflection_score": reflection_score,
                        "threshold": 0.3,
                    },
                    action_items=[
                        "Monitor drift trend over next 7 days",
                        "Prepare new training data pipeline",
                        "Schedule retraining job for next week",
                    ],
                    estimated_impact="May prevent further accuracy degradation",
                    docs_link="/docs/retraining",
                )
            )

        if feature_reflection:
            max_feature = max(feature_reflection.items(), key=lambda x: x[1])
            if (
                max_feature[1] > 0.6
                and len([f for f in feature_reflection.values() if f > 0.3]) == 1
            ):
                recommendations.append(
                    Recommendation(
                        priority="high",
                        category="investigate",
                        title="Investigate data pipeline for " + max_feature[0],
                        description=f"Single feature '{max_feature[0]}' shows high reflection shift ({max_feature[1]:.2f}). Possible upstream data quality issue.",
                        evidence={
                            "feature": max_feature[0],
                            "feature_reflection": max_feature[1],
                            "other_features": {
                                k: v
                                for k, v in feature_reflection.items()
                                if k != max_feature[0]
                            },
                        },
                        action_items=[
                            f"Check data pipeline for '{max_feature[0]}'",
                            "Verify upstream data source schema",
                            "Check for missing values or outliers in recent data",
                            "Review feature engineering code",
                        ],
                        estimated_Impact="May fix root cause of reflection shift",
                        docs_link="/docs/data-quality",
                    )
                )

        return recommendations

    def _analyze_alert(self, model_id: str, alert: Alert) -> List[Recommendation]:
        """Analyze alert and generate recommendations."""
        recommendations = []

        if alert.status != "firing":
            return recommendations

        if alert.severity == "critical":
            if (
                "reflection" in alert.metric_name.lower()
                if alert.metric_name
                else False
            ):
                recommendations.append(
                    Recommendation(
                        priority="critical",
                        category="retrain",
                        title="Critical reflection alert - immediate action required",
                        description=alert.message,
                        evidence={
                            "alert_id": alert.id,
                            "alert_name": alert.alert_name,
                            "metric_name": alert.metric_name,
                            "metric_value": alert.metric_value,
                            "threshold": alert.threshold,
                        },
                        action_items=[
                            "Acknowledge alert and investigate",
                            "Review recent data distribution changes",
                            "Consider rolling back to previous model version",
                            "Prepare retraining with fresh data",
                        ],
                        estimated_impact="Critical - model may be making incorrect predictions",
                        docs_link="/docs/alerts",
                    )
                )

        elif alert.severity == "warning":
            recommendations.append(
                Recommendation(
                    priority="medium",
                    category="monitor",
                    title="Warning alert - increase monitoring",
                    description=alert.message,
                    evidence={
                        "alert_id": alert.id,
                        "alert_name": alert.alert_name,
                        "metric_name": alert.metric_name,
                        "metric_value": alert.metric_value,
                    },
                    action_items=[
                        "Monitor this metric closely for 24-48 hours",
                        "Check if this is a temporary anomaly",
                        "Prepare to investigate if condition worsens",
                    ],
                    docs_link="/docs/alerts",
                )
            )

        return recommendations

    def _analyze_accuracy(
        self,
        model_id: str,
        accuracy: float,
        reflection_result: Optional[ReflectionResult],
    ) -> List[Recommendation]:
        """Analyze accuracy metrics and generate recommendations."""
        recommendations = []

        if accuracy < 0.7:
            reflection_score = (
                reflection_result.overall_reflection_score if reflection_result else 0
            )
            if reflection_score < 0.2:
                recommendations.append(
                    Recommendation(
                        priority="high",
                        category="investigate",
                        title="Low accuracy with low reflection - possible label shift",
                        description=f"Accuracy dropped to {accuracy:.2%} but reflection is low. This suggests concept shift or label shift - new labeling round needed.",
                        evidence={
                            "accuracy": accuracy,
                            "reflection_score": reflection_score,
                        },
                        action_items=[
                            "Review recent ground truth labels for errors",
                            "Collect new labeled data with current labels",
                            "Consider if problem definition has changed",
                            "Do NOT retrain on old labels - will make things worse",
                        ],
                        estimated_impact="Accurate labels may restore performance",
                        docs_link="/docs/label-shift",
                    )
                )

        return recommendations

    def compute_health_score(
        self,
        model_id: str,
        reflection_score: Optional[float] = None,
        accuracy: Optional[float] = None,
        active_alerts: int = 0,
    ) -> Dict[str, Any]:
        """
        Compute health score (0-100) for a model.

        Algorithm: start at 100, deduct points for drift severity,
        accuracy drop, active alerts, recommendation urgency.
        """
        score = 100
        breakdown = {
            "reflection_deduction": 0,
            "accuracy_deduction": 0,
            "alert_deduction": 0,
            "total_deductions": 0,
        }

        if reflection_score is not None:
            if reflection_score > 0.7:
                reflection_deduction = 40
            elif reflection_score > 0.5:
                reflection_deduction = 25
            elif reflection_score > 0.3:
                reflection_deduction = 10
            elif reflection_score > 0.15:
                reflection_deduction = 5
            else:
                reflection_deduction = 0
            score -= reflection_deduction
            breakdown["reflection_deduction"] = reflection_deduction

        if accuracy is not None:
            if accuracy < 0.5:
                accuracy_deduction = 40
            elif accuracy < 0.7:
                accuracy_deduction = 25
            elif accuracy < 0.85:
                accuracy_deduction = 10
            elif accuracy < 0.95:
                accuracy_deduction = 3
            else:
                accuracy_deduction = 0
            score -= accuracy_deduction
            breakdown["accuracy_deduction"] = accuracy_deduction

        if active_alerts > 0:
            if active_alerts >= 3:
                alert_deduction = 20
            elif active_alerts >= 2:
                alert_deduction = 10
            else:
                alert_deduction = 5
            score -= alert_deduction
            breakdown["alert_deduction"] = alert_deduction

        breakdown["total_deductions"] = (
            breakdown["reflection_deduction"]
            + breakdown["accuracy_deduction"]
            + breakdown["alert_deduction"]
        )
        score = max(0, min(100, score))

        trend = "stable"
        if score >= 80:
            trend = "improving"
        elif score < 60:
            trend = "degrading"

        return {
            "score": score,
            "breakdown": breakdown,
            "trend": trend,
            "status": self._get_status_message(score),
        }

    def _get_status_message(self, score: int) -> str:
        """Get plain English status message based on score."""
        if score >= 80:
            return "Model is performing normally. No action needed."
        elif score >= 60:
            return "Slight reflection shift detected. Monitoring closely."
        elif score >= 40:
            return "Accuracy has dropped. Retraining recommended."
        else:
            return "Critical issue detected. Immediate action required."

    def _priority_score(self, rec: Recommendation) -> int:
        """Calculate priority score for sorting."""
        priority_values = {
            "critical": 4,
            "high": 3,
            "medium": 2,
            "low": 1,
        }
        return priority_values.get(rec.priority, 0)


recommendation_engine = RecommendationEngine()
