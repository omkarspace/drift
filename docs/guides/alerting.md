# Alerting Guide

Configure alerts for drift detection, model degradation, and system health via the Darpan backend API or Prometheus/Alertmanager.

## Alert Types

| Alert | Trigger | Severity |
|-------|---------|----------|
| Drift Alert | Mirror Limit exceeded | Warning/Critical |
| Performance Alert | Accuracy drop | Warning/Critical |
| Latency Alert | Response time > threshold | Warning |
| System Alert | Service down | Critical |

## Mirror Limit Alerts

### Threshold Definition (YAML)

Define "Critical Drift" thresholds in your monitoring configuration:

```yaml
mirror_limits:
  - name: data_drift_psi
    metric: darpan_reflection_distortion_score
    threshold: 0.2
    severity: critical
    action: retraining

  - name: feature_drift_ks
    metric: darpan_reflection_distortion_score
    threshold: 0.15
    severity: warning
    action: investigation
```

## Webhook Alerts

### Retraining Pipeline Webhook

```json
{
  "event": "critical_drift_detected",
  "model_id": "churn-prediction-v2",
  "drift_score": 0.35,
  "exceeded_limits": ["psi", "ks_income"],
  "triggered_at": "2024-01-15T10:30:00Z",
  "retraining_url": "https://ml-pipeline.com/trigger?model=churn"
}
```

## Alert Channels

Configure alert channels via the Darpan backend API (POST `/api/v1/alerts/channels`) or use Prometheus Alertmanager for flexible routing to Slack, email, PagerDuty, and more.

## Prometheus Alert Rules

```yaml
groups:
  - name: darpan_alerts
    interval: 30s
    rules:
      # Critical Drift Alert
      - alert: CriticalDriftDetected
        expr: darpan_reflection_distortion_score > 0.2
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Critical drift detected on {{ $labels.model }}"
          description: "PSI score is {{ $value }}, exceeds threshold of 0.2"

      # Warning Drift Alert
      - alert: ModerateDriftDetected
        expr: darpan_reflection_distortion_score > 0.1
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "Moderate drift on {{ $labels.model }}"

      # High Latency Alert
      - alert: HighPredictionLatency
        expr: histogram_quantile(0.95, darpan_prediction_latency_seconds) > 1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High prediction latency"
```

## Alert Manager Integration

### Configure Alertmanager

```yaml
# alertmanager/alertmanager.yml
route:
  group_by: ['model', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'default'

receivers:
  - name: 'default'
    slack_configs:
      - channel: '#ml-alerts'
    email_configs:
      - to: 'team@company.com'
    webhook_configs:
      - url: 'http://darpan:8000/api/v1/alerts/webhook'
```

### Alert Routing

```yaml
route:
  routes:
    - match:
        severity: critical
      receiver: critical-team
      continue: true
    - match:
        severity: warning
      receiver: ml-team
```

## Alert History

Query alert history via the Darpan backend API:

```bash
curl http://localhost:8000/api/v1/alerts/history?model_id=churn-model&start_date=2024-01-01&end_date=2024-01-31
```

## Testing Alerts

Test drift alerts by checking against baseline data:

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="test-model")

# Set baseline data
mirror.set_mirror_baseline(
    data="path/to/baseline.csv",
    target_column="target"
)
```

For full alert testing, use the backend's alert simulation endpoint or Prometheus's built-in testing tools.

## Best Practices

1. **Start with high thresholds** to avoid alert fatigue
2. **Use grace periods** to filter transient issues
3. **Group related alerts** to reduce noise
4. **Include context** in alert messages
5. **Set up escalation** for critical alerts
6. **Test alerts regularly** to ensure they work
