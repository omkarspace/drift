"""
Recommendations Engine for Drift Platform.

Rule-based engine that maps monitoring events to actionable recommendations.
Called after every monitoring loop and after every alert is created.
"""

import logging
from dataclasses import dataclass
from typing import Optional, List, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)


@dataclass
class DriftResult:
    """Drift detection result from monitoring."""
    overall_drift_score: float
    feature_drift: Dict[str, float]
    prediction_drift: float
    data_drift: float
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
    category: str  # "retrain", "investigate", "data_pipeline", "model_config", "monitor"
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
            "drift": 0.4,
            "accuracy": 0.4,
            "alerts": 0.2,
        }

    def get_recommendations(
        self,
        model_id: str,
        drift_result: Optional[DriftResult],
        accuracy: Optional[float],
        alert: Optional[Alert] = None,
    ) -> List[Recommendation]:
        """
        Returns a prioritized list of Recommendation objects.
        """
        recommendations = []

        if drift_result:
            recommendations.extend(self._analyze_drift(model_id, drift_result, accuracy))

        if alert:
            recommendations.extend(self._analyze_alert(model_id, alert))

        if accuracy is not None:
            recommendations.extend(self._analyze_accuracy(model_id, accuracy, drift_result))

        recommendations.sort(key=self._priority_score, reverse=True)
        return recommendations[:10]

    def _analyze_drift(
        self,
        model_id: str,
        drift_result: DriftResult,
        accuracy: Optional[float],
    ) -> List[Recommendation]:
        """Analyze drift results and generate recommendations."""
        recommendations = []
        drift_score = drift_result.overall_drift_score
        feature_drift = drift_result.feature_drift

        if drift_score > 0.5 and accuracy and accuracy < 0.9:
            recommendations.append(Recommendation(
                priority="critical",
                category="retrain",
                title="Immediate retraining recommended",
                description=f"Drift score {drift_score:.2f} exceeds 0.5 with accuracy drop detected. Model needs retraining.",
                evidence={
                    "drift_score": drift_score,
                    "accuracy": accuracy,
                    "threshold": 0.5,
                },
                action_items=[
                    "Collect fresh training data from recent time period",
                    "Focus on features with highest drift: " + ", ".join(
                        sorted(feature_drift.items(), key=lambda x: x[1], reverse=True)[:3]
                    ),
                    "Retrain model with combined historical + new data",
                    "Validate on holdout set before deployment",
                ],
                estimated_impact="May restore accuracy by ~4-8%",
                docs_link="/docs/retraining",
            ))

        elif drift_score > 0.3 and drift_score <= 0.5:
            recommendations.append(Recommendation(
                priority="high",
                category="retrain",
                title="Schedule retraining within 1 week",
                description=f"Moderate drift detected (score: {drift_score:.2f}). Schedule retraining to prevent degradation.",
                evidence={
                    "drift_score": drift_score,
                    "threshold": 0.3,
                },
                action_items=[
                    "Monitor drift trend over next 7 days",
                    "Prepare new training data pipeline",
                    "Schedule retraining job for next week",
                ],
                estimated_impact="May prevent further accuracy degradation",
                docs_link="/docs/retraining",
            ))

        if feature_drift:
            max_feature = max(feature_drift.items(), key=lambda x: x[1])
            if max_feature[1] > 0.6 and len([f for f in feature_drift.values() if f > 0.3]) == 1:
                recommendations.append(Recommendation(
                    priority="high",
                    category="investigate",
                    title="Investigate data pipeline for " + max_feature[0],
                    description=f"Single feature '{max_feature[0]}' shows high drift ({max_feature[1]:.2f}). Possible upstream data quality issue.",
                    evidence={
                        "feature": max_feature[0],
                        "feature_drift": max_feature[1],
                        "other_features": {k: v for k, v in feature_drift.items() if k != max_feature[0]},
                    },
                    action_items=[
                        f"Check data pipeline for '{max_feature[0]}'",
                        "Verify upstream data source schema",
                        "Check for missing values or outliers in recent data",
                        "Review feature engineering code",
                    ],
                    estimated_Impact="May fix root cause of drift",
                    docs_link="/docs/data-quality",
                ))

        return recommendations

    def _analyze_alert(self, model_id: str, alert: Alert) -> List[Recommendation]:
        """Analyze alert and generate recommendations."""
        recommendations = []

        if alert.status != "firing":
            return recommendations

        if alert.severity == "critical":
            if "drift" in alert.metric_name.lower() if alert.metric_name else False:
                recommendations.append(Recommendation(
                    priority="critical",
                    category="retrain",
                    title="Critical drift alert - immediate action required",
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
                ))

        elif alert.severity == "warning":
            recommendations.append(Recommendation(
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
            ))

        return recommendations

    def _analyze_accuracy(
        self,
        model_id: str,
        accuracy: float,
        drift_result: Optional[DriftResult],
    ) -> List[Recommendation]:
        """Analyze accuracy metrics and generate recommendations."""
        recommendations = []

        if accuracy < 0.7:
            drift_score = drift_result.overall_drift_score if drift_result else 0
            if drift_score < 0.2:
                recommendations.append(Recommendation(
                    priority="high",
                    category="investigate",
                    title="Low accuracy with low drift - possible label shift",
                    description=f"Accuracy dropped to {accuracy:.2%} but drift is low. This suggests concept drift or label shift - new labeling round needed.",
                    evidence={
                        "accuracy": accuracy,
                        "drift_score": drift_score,
                    },
                    action_items=[
                        "Review recent ground truth labels for errors",
                        "Collect new labeled data with current labels",
                        "Consider if problem definition has changed",
                        "Do NOT retrain on old labels - will make things worse",
                    ],
                    estimated_impact="Accurate labels may restore performance",
                    docs_link="/docs/label-shift",
                ))

        return recommendations

    def compute_health_score(
        self,
        model_id: str,
        drift_score: Optional[float] = None,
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
            "drift_deduction": 0,
            "accuracy_deduction": 0,
            "alert_deduction": 0,
            "total_deductions": 0,
        }

        if drift_score is not None:
            if drift_score > 0.7:
                drift_deduction = 40
            elif drift_score > 0.5:
                drift_deduction = 25
            elif drift_score > 0.3:
                drift_deduction = 10
            elif drift_score > 0.15:
                drift_deduction = 5
            else:
                drift_deduction = 0
            score -= drift_deduction
            breakdown["drift_deduction"] = drift_deduction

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

        breakdown["total_deductions"] = breakdown["drift_deduction"] + breakdown["accuracy_deduction"] + breakdown["alert_deduction"]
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
            return "Slight data drift detected. Monitoring closely."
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