# Drift Detection Guide

Comprehensive guide to drift detection methods in Darpan. "Distortion" is Darpan's term for drift - when the model no longer accurately reflects the data.

## Overview

Drift detection identifies when the statistical properties of input data change over time, degrading model performance.

```
┌────────────────┐     ┌─────────────┐     ┌──────────────┐
│  Reference     │     │   Current   │     │   Drift      │
│   Data         │────▶│   Data      │────▶│   Detection  │
│  (baseline)    │     │  (today)    │     │   Results    │
└────────────────┘     └─────────────┘     └──────────────┘
```

## Detection Methods

### 1. Population Stability Index (PSI)

Measures overall population shift between baseline and current data.

**Best for**: Overall distribution changes

```python
from evidently.report import Report
from evidently.metric_preset import DataDriftPreset

report = Report(metrics=[
    DataDriftPreset()
])

report.run(
    reference_data=baseline_df,
    current_data=current_df
)

# Get PSI score
psi_score = report.as_dict()["metrics"]["data_drift"]["psi"]
```

**Thresholds**:

| PSI Value | Status | Action |
|-----------|--------|--------|
| < 0.1 | Stable | No action |
| 0.1 - 0.2 | Minor shift | Monitor |
| 0.2 - 0.5 | Significant | Alert |
| > 0.5 | Critical | Immediate action |

### 2. Kullback-Leibler (KL) Divergence

Measures information loss when using baseline distribution to model current data.

**Best for**: Feature-level drift detection

```python
from evidently.metrics import KLDivergenceMetric

report = Report(metrics=[
    KLDivergenceMetric(feature_name="age"),
    KLDivergenceMetric(feature_name="income")
])
```

**Interpretation**:
- KL = 0: No drift (identical distributions)
- KL > 0.1: Significant drift detected

### 3. Kolmogorov-Smirnov (KS) Test

Non-parametric test comparing two distributions.

**Best for**: Continuous numerical features

```python
from evidently.metric_preset import DataDriftPreset

report = Report(metrics=[
    DataDriftPreset()
])

# Returns per-feature KS statistics
results = report.as_dict()
for feature in results["metrics"]["data_drift"]["features"]:
    print(f"{feature['name']}: KS={feature['ks_statistic']}")
```

**Thresholds**:
- KS < 0.1: Stable
- 0.1 - 0.2: Moderate drift
- KS > 0.2: Significant drift

### 4. Chi-Squared Test

Tests categorical feature distribution changes.

**Best for**: Categorical features

```python
from evidently.metric_preset import DataDriftPreset

# Automatically applies Chi-Squared to categorical features
report = Report(metrics=[
    DataDriftPreset()
])
```

## Implementation with Evidently AI

### Batch Processing

```python
from evidently.report import Report
from evidently.metric_preset import DataDriftPreset, TargetDriftPreset

def check_drift(reference_data, current_data):
    report = Report(metrics=[
        DataDriftPreset(),
        TargetDriftPreset(),
    ])
    
    report.run(
        reference_data=reference_data,
        current_data=current_data
    )
    
    return report
```

### Online (Streaming) Processing

For real-time drift detection, use the `river` library:

```python
from river import drift

# ADWIN detector - adaptive windowing
detector = drift.ADWIN()

for value in data_stream:
    detector.update(value)
    if detector.drift_detected:
        print(f"Drift detected at index {i}")
        # Trigger alert
```

### Supported Detectors

| Detector | Use Case |
|----------|----------|
| `drift.ADWIN` | Adaptive windowing |
| `drift.DDM` | Early drift detection |
| `drift.EDDM` | Early DDM variant |
| `drift.HDDM_A` | Hoeffding bound |
| `drift.HDDM_W` | Weighted Hoeffding |

## Mirror Limits (Thresholds)

"Mirror Limits" are Darpan's term for drift thresholds.

### Configuration

```python
mirror_limits = [
    {"metric_name": "psi", "threshold": 0.2, "sensitivity": "high"},
    {"metric_name": "ks_age", "threshold": 0.15, "sensitivity": "medium"},
    {"metric_name": "ks_income", "threshold": 0.1, "sensitivity": "high"},
]
```

### Grace Period

Implement 3-run grace period for transient distortions:

```python
class MirrorLimit:
    def __init__(self, threshold, grace_period=3):
        self.threshold = threshold
        self.grace_period = grace_period
        self.consecutive_breaches = 0
    
    def check(self, value):
        if value > self.threshold:
            self.consecutive_breaches += 1
            if self.consecutive_breaches >= self.grace_period:
                return True  # Alert triggered
        else:
            self.consecutive_breaches = 0
        return False
```

## Prometheus Metrics

All drift metrics are exported:

```
# Distortion score
darpan_reflection_distortion_score{model="churn", feature="age"} 0.15

# Mirror limit status
darpan_reflection_mirror_limit_exceeded{model="churn", metric="psi"} 0

# Detection latency
darpan_reflection_latency_ms{model="churn"} 245.3
```

## Grafana Integration

### Dashboard Panel Configuration

```json
{
  "title": "Drift Detection",
  "type": "timeseries",
  "targets": [
    {
      "expr": "darpan_reflection_distortion_score"
    }
  ],
  "fieldConfig": {
    "defaults": {
      "thresholds": {
        "mode": "absolute",
        "steps": [
          {"value": 0, "color": "green"},
          {"value": 0.1, "color": "yellow"},
          {"value": 0.2, "color": "red"}
        ]
      }
    }
  }
}
```

### Alert Rules

```yaml
groups:
  - name: drift_alerts
    rules:
      - alert: HighDriftPSI
        expr: darpan_reflection_distortion_score > 0.2
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High drift detected on {{ $labels.model }}"
```

## Best Practices

1. **Use multiple methods**: Combine PSI, KS, and KL for comprehensive coverage
2. **Set appropriate thresholds**: Start conservative, adjust based on observations
3. **Implement grace periods**: Avoid alerts for transient noise
4. **Monitor features individually**: Identify which features are drifting
5. **Track over time**: Trend analysis is more valuable than point-in-time values

## Troubleshooting

### High False Positives
- Increase threshold
- Add grace period
- Check for data pipeline issues

### Missed Drift
- Lower threshold
- Decrease grace period
- Add additional detection methods

### Performance Issues
- Use sampling for large datasets
- Cache reference data
- Use online detection for streaming