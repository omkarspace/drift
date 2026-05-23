"""
Notification templates for different alert types.
"""

from typing import Dict, Any, Callable
from dataclasses import dataclass


@dataclass
class NotificationTemplate:
    """Notification template."""
    id: str
    title: str
    message_template: str
    severity: str
    channels: list
    
    def render(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Render template with context."""
        return {
            "title": self.title.format(**context),
            "message": self.message_template.format(**context),
            "severity": self.severity,
            "channels": self.channels
        }


class NotificationTemplates:
    """Collection of notification templates."""
    
    DRIFT_DETECTED = NotificationTemplate(
        id="drift_detected",
        title="🚨 Drift Detected: {model_name}",
        message_template=(
            "Drift score for {model_name} is {drift_score:.1%}, "
            "exceeding the {threshold:.1%} threshold. "
            "Component drift: {component_details}"
        ),
        severity="warning",
        channels=["in_app", "slack", "email"]
    )
    
    HIGH_DRIFT = NotificationTemplate(
        id="high_drift",
        title="🔴 Critical Drift: {model_name}",
        message_template=(
            "CRITICAL: {model_name} drift score is {drift_score:.1%}. "
            "Immediate action recommended. "
            "Prediction distribution shifted by {shift:.1%}."
        ),
        severity="critical",
        channels=["in_app", "slack", "email", "pagerduty"]
    )
    
    MODEL_DEGRADED = NotificationTemplate(
        id="model_degraded",
        title="⚠️ Model Performance Degraded: {model_name}",
        message_template=(
            "{model_name} accuracy dropped from {baseline_accuracy:.1%} "
            "to {current_accuracy:.1%} (Δ{change:.1%}). "
            "Consider retraining."
        ),
        severity="warning",
        channels=["in_app", "slack", "email"]
    )
    
    LATENCY_SPIKE = NotificationTemplate(
        id="latency_spike",
        title="⏱️ Latency Spike: {model_name}",
        message_template=(
            "{model_name} P99 latency increased from {baseline_latency}ms "
            "to {current_latency}ms (+{increase:.0f}%). "
            "Check for infrastructure issues."
        ),
        severity="warning",
        channels=["in_app", "slack"]
    )
    
    ERROR_RATE_HIGH = NotificationTemplate(
        id="error_rate_high",
        title="❌ High Error Rate: {model_name}",
        message_template=(
            "{model_name} error rate is {error_rate:.2%}, "
            "exceeding the {threshold:.2%} threshold. "
            "{error_count} errors in the last hour."
        ),
        severity="critical",
        channels=["in_app", "slack", "email", "pagerduty"]
    )
    
    RETRAINING_COMPLETE = NotificationTemplate(
        id="retraining_complete",
        title="✅ Model Retrained: {model_name}",
        message_template=(
            "{model_name} retraining completed. "
            "New accuracy: {new_accuracy:.1%} (vs {old_accuracy:.1%}). "
            "Auto-deployed to production."
        ),
        severity="info",
        channels=["in_app", "slack"]
    )
    
    API_KEY_EXPIRING = NotificationTemplate(
        id="api_key_expiring",
        title="🔑 API Key Expiring: {key_name}",
        message_template=(
            "API key '{key_name}' will expire in {days_remaining} days. "
            "Rotated to avoid service interruption."
        ),
        severity="warning",
        channels=["in_app", "email"]
    )
    
    ANOMALY_DETECTED = NotificationTemplate(
        id="anomaly_detected",
        title="🔍 Anomaly Detected: {model_name}",
        message_template=(
            "Unusual pattern detected in {model_name}. "
            "Feature '{feature_name}' value {value} is {severity}. "
            "Expected range: {expected_range}."
        ),
        severity="info",
        channels=["in_app"]
    )
    
    @classmethod
    def get_template(cls, template_id: str) -> NotificationTemplate:
        """Get template by ID."""
        templates = {
            "drift_detected": cls.DRIFT_DETECTED,
            "high_drift": cls.HIGH_DRIFT,
            "model_degraded": cls.MODEL_DEGRADED,
            "latency_spike": cls.LATENCY_SPIKE,
            "error_rate_high": cls.ERROR_RATE_HIGH,
            "retraining_complete": cls.RETRAINING_COMPLETE,
            "api_key_expiring": cls.API_KEY_EXPIRING,
            "anomaly_detected": cls.ANOMALY_DETECTED,
        }
        return templates.get(template_id)
    
    @classmethod
    def get_all_templates(cls) -> Dict[str, str]:
        """Get all template IDs and names."""
        return {
            "drift_detected": "Drift Detected",
            "high_drift": "High Drift (Critical)",
            "model_degraded": "Model Performance Degraded",
            "latency_spike": "Latency Spike",
            "error_rate_high": "High Error Rate",
            "retraining_complete": "Retraining Complete",
            "api_key_expiring": "API Key Expiring",
            "anomaly_detected": "Anomaly Detected",
        }


def send_notification(
    template_id: str,
    context: Dict[str, Any],
    user_id: str = None
) -> Dict[str, Any]:
    """Send notification using template."""
    template = NotificationTemplates.get_template(template_id)
    
    if not template:
        return {"error": f"Template {template_id} not found"}
    
    rendered = template.render(context)
    
    # In production, send to notification service
    return {
        "notification_id": f"notif_{template_id}_{context.get('model_name', 'unknown')}",
        **rendered,
        "sent_to": user_id or "workspace"
    }