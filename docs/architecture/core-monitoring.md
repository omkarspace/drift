# Core Monitoring Engine

The Core Monitoring Engine integrates Evidently AI with Prometheus to create a powerful "Stateless to Stateful" pipeline for ML model observability.

## Architecture Overview

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐     ┌────────────┐
│   darpan-sdk │────▶│  FastAPI    │────▶│  Evidently  │────▶│ Prometheus │
│  (compute    │     │   Backend   │     │   (snapshots)│     │ (time-series)│
│   local      │     │   (port 8000)│     │             │     │              │
│   snapshots)│     │              │     │             │     │              │
└─────────────┘     └──────────────┘     └─────────────┘     └────────────┘
                                                                              │
                                                                              ▼
                                                                        ┌────────────┐
                                                                        │  Grafana   │
                                                                        │ (dashboards)│
                                                                        └────────────┘
```

## SDK Optimization Strategy

Instead of sending every raw data point to the FastAPI server, the darpan-sdk computes local snapshots/embeddings and sends the statistical summary to the API.

### Benefits
- **Reduced Latency**: Local computation minimizes API round-trips
- **Lower Egress Costs**: Aggregate statistics instead of raw data
- **Offline Capability**: Compute locally, sync when connected

### Implementation

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="production-model"
)

# SDK computes local statistical summary
# Sends aggregate to API (not raw data points)
mirror.log_reflection(
    features={"age": 34, "balance": 1200, "tenure": 12},
    prediction=1,
    confidence=0.87
)
```

## Drift Detection Methods

### 1. Population Stability Index (PSI)

Measures the shift in population distribution between baseline and current data.

```python
from evidently.dashboard import Dashboard
from evidently.tabs import DriftTab

dashboard = Dashboard(tabs=[DriftTab()])
dashboard.calculate(
    reference_data=baseline_df,
    current_data=current_df
)
```

**Thresholds:**
- PSI < 0.1: No significant change
- 0.1 ≤ PSI < 0.2: Minor shift (monitor)
- PSI ≥ 0.2: Significant shift (alert)

### 2. Kullback-Leibler (KL) Divergence

Measures distribution drift for continuous features.

```python
from evidently.metrics import KLDivergenceMetric

report = Report(metrics=[
    KLDivergenceMetric(feature_name="feature_name")
])
```

### 3. Kolmogorov-Smirnov (KS) Test

Feature-level drift detection for numerical features.

```python
from evidently.metric_preset import DataDriftPreset

report = Report(metrics=[
    DataDriftPreset(),
])
```

### 4. Chi-Squared Test

Categorical feature drift detection.

```python
from evidently.metric_preset import DataDriftPreset

report = Report(metrics=[
    DataDriftPreset(),
])
```

## Prometheus Metrics

All Prometheus metrics follow Darpan naming conventions:

| Metric | Type | Description |
|--------|------|-------------|
| `darpan_reflection_distortion_score` | Gauge | Current KS/Chi2 score |
| `darpan_reflection_mirror_limit_exceeded` | Gauge | Binary alert trigger |
| `darpan_reflection_latency_ms` | Histogram | Reflection job time |
| `darpan_predictions_total` | Counter | Total predictions |
| `darpan_drift_alerts_total` | Counter | Drift alert count |

## Grafana Integration

See [Grafana Plan](../../grafana/README_Grafana_Plan.md) for dashboard provisioning details.

### Dashboard Features
- Real-time drift visualization
- Mirror Limit threshold lines
- Alert history and trends
- Workspace-filtered views