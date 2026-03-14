# AI Model Performance Monitoring Platform - Improvement Plan

## Executive Summary

This document outlines a comprehensive improvement plan for the AI Model Performance Monitoring platform based on an engineering-grade review. The plan addresses critical reliability issues, statistical robustness, observability gaps, and security hardening.

---

## Current State Assessment

### Architecture Overview
- **FastAPI** backend with Prometheus metrics
- **Evidently** for batch drift detection
- **Pushgateway** for metrics (anti-pattern for long-running services)
- **PostgreSQL** for data storage
- **Next.js** frontend with Grafana dashboards
- **OpenTelemetry** infrastructure present but disabled

### Key Issues Identified
1. Pushgateway used for continuous monitoring loop (should scrape)
2. No histogram buckets for latency percentiles
3. Single-threshold alerting (no SLO burn-rate)
4. Single drift heuristic (no multi-test approach)
5. No online concept drift detection
6. OpenTelemetry disabled by default
7. No database partitioning/TTL
8. No slice/fairness monitoring
9. Container hardening not implemented
10. No progressive delivery for models

---

## Priority 1: Critical Reliability & Metrics (High Impact)

### 1.1 Replace Pushgateway with Prometheus Scraping

**Problem**: Pushgateway is designed for short-lived batch jobs, not continuous monitoring services. It becomes a bottleneck, hides instance health, and doesn't expire stale series.

**Solution**: Convert monitoring service to expose `/metrics` endpoint and have Prometheus scrape it.

```mermaid
graph LR
    A[Monitoring Service] -->|Exposes /metrics| B[Prometheus]
    B -->|Scrape every 15s| A
    C[Pushgateway] -.->|Remove| D[Deprecated]
```

**Files to Modify**:
- `monitoring/evidently_job.py` - Replace `push_to_gateway()` with Prometheus Gauge exposed via HTTP
- `monitoring/metrics_utils.py` - Update `push_custom_metrics()` to expose metrics
- `prometheus/prometheus.yml` - Add scrape config for monitoring service
- `docker-compose.yml` - Remove pushgateway dependency

**Implementation**:
```python
# In monitoring service, expose metrics instead of pushing
from prometheus_client import start_http_server, Gauge

# Replace push_to_gateway with:
monitoring_metrics = {}
def expose_metrics_server(port=8001):
    start_http_server(port)
```

### 1.2 Add Histogram Buckets for Latency Percentiles

**Problem**: Using `summary` quantiles or naive calculations gives poor multi-instance aggregation.

**Solution**: Use histograms with well-chosen buckets and `histogram_quantile()` in PromQL.

**Recommended Buckets**:
```python
LATENCY_BUCKETS = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]  # seconds
```

**Files to Modify**:
- `model_api/app/main.py` - Update Histogram metric definition
- `prometheus/rules.yml` - Update latency alert queries

**PromQL for Percentiles**:
```promql
# p50
histogram_quantile(0.50, rate(model_request_latency_seconds_bucket[5m]))

# p95
histogram_quantile(0.95, rate(model_request_latency_seconds_bucket[5m]))

# p99
histogram_quantile(0.99, rate(model_request_latency_seconds_bucket[5m]))
```

### 1.3 Implement SLO Burn-Rate Alerts

**Problem**: Fixed thresholds like `accuracy < 0.7` cause alert fatigue and don't tie to reliability budgets.

**Solution**: Implement multi-window, multi-burn-rate alerts following Google SRE practices.

```mermaid
graph TD
    A[SLO: 99.9% Availability] --> B[Error Budget: 0.1%]
    B --> C{Burn Rate}
    C -->|Fast: 1h > 10%| D[Critical Alert]
    C -->|Slow: 24h > 1%| E[Warning Alert]
    D --> F[Page On-Call]
    E --> G[Track in Dashboard]
```

**Files to Modify**:
- `prometheus/rules.yml` - Add SLO burn-rate rules
- `alertmanager/alertmanager.yml` - Add inhibition and grouping

**Example SLO Alert Rule**:
```yaml
- alert: MLModelSLOErrorBudgetBurnFast
  expr: |
    (
      sum(rate(model_predictions_total{status="error"}[1h])) 
      / sum(rate(model_predictions_total[1h]))
    ) > (0.1 / 100)
  for: 2m
  labels:
    severity: critical
  annotations:
    summary: "Fast error budget burning"
    description: "Error budget burning at >10%/hour"

- alert: MLModelSLOErrorBudgetBurnSlow
  expr: |
    (
      sum(rate(model_predictions_total{status="error"}[24h])) 
      / sum(rate(model_predictions_total[24h]))
    ) > (0.1 / 100)
  for: 1h
  labels:
    severity: warning
  annotations:
    summary: "Slow error budget burning"
    description: "Error budget burning at >1%/day"
```

---

## Priority 2: Statistical Robustness & Observability

### 2.1 Enhance Drift Detection with Multi-Test Approach

**Problem**: Single drift heuristic (PSI > 0.3) is not universal and feature-dependent.

**Solution**: Combine multiple statistical tests per feature type:
- **Numeric**: KS Test, Wasserstein Distance, Jensen-Shannon
- **Categorical**: Chi-Squared, CSI (Characterization Similarity Index)
- **Dataset-level**: Aggregate N% of features drifted

**Files to Modify**:
- `monitoring/evidently_job.py` - Add multi-test drift calculation
- `monitoring/drift_detector.py` - New module for advanced drift detection

**Implementation**:
```python
from scipy.stats import ks_2samp, chi2_contingency
from scipy.spatial.distance import jensenshannon
import numpy as np

def calculate_multi_test_drift(current, reference, column_type="numeric"):
    results = {}
    
    if column_type == "numeric":
        # KS Test
        ks_stat, ks_pval = ks_2samp(current, reference)
        results['ks_statistic'] = ks_stat
        results['ks_pvalue'] = ks_pval
        
        # Wasserstein Distance
        results['wasserstein'] = np.abs(np.mean(current) - np.mean(reference))
        
        # Jensen-Shannon
        js_dist = jensenshannon(current, reference)
        results['jensen_shannon'] = js_dist
        
    elif column_type == "categorical":
        # Chi-Squared
        chi2, p_value, dof, expected = chi2_contingency([current, reference])
        results['chi2_statistic'] = chi2
        results['chi2_pvalue'] = p_value
    
    return results
```

### 2.2 Add Online Concept Drift Detection with River

**Problem**: Batch Evidently can't detect gradual/abrupt changes in streaming scenarios.

**Solution**: Add River library detectors (ADWIN, DDM, EDDM) for online drift detection.

**Files to Add**:
- `monitoring/online_drift_detector.py` - New module
- Update `monitoring/evidently_job.py` to integrate

**Implementation**:
```python
from river import drift

class OnlineDriftDetector:
    def __init__(self, drift_detector_type="ADWIN"):
        if drift_detector_type == "ADWIN":
            self.detector = drift.ADWIN()
        elif drift_detector_type == "DDM":
            self.detector = drift.DDM()
        elif drift_detector_type == "EDDM":
            self.detector = drift.EDDM()
    
    def add_element(self, value: float):
        # Add prediction or probability to detector
        self.detector.update(value)
        
    def drift_detected(self) -> bool:
        return self.detector.drift_detected
    
    def get_warning(self) -> bool:
        return getattr(self.detector, 'warning_detected', False)
```

### 2.3 Enable OpenTelemetry End-to-End Tracing

**Problem**: No distributed tracing for debugging request flows.

**Solution**: Enable OpenTelemetry with OTLP export to backend (Tempo/Jaeger).

**Files to Modify**:
- `model_api/app/observability.py` - Enable OTEL by default
- `docker-compose.yml` - Add Tempo/Jaeger service
- `.env` - Add OTEL configuration

**Environment Variables**:
```bash
OTEL_ENABLED=true
OTEL_EXPORTER_OTLP_ENDPOINT=http://tempo:4317
OTEL_SERVICE_NAME=ml-model-api
```

---

## Priority 3: Data & Frontend Improvements

### 3.1 Database Partitioning and TTL

**Problem**: Single predictions table grows unbounded; no PII handling.

**Solution**: 
- Partition by time range + model_id
- Add TTL for raw features
- Store only non-PII fields in JSONB

**Files to Modify**:
- `model_api/app/db/models.py` - Add partitioning
- `postgres/init/01-init.sql` - Add partition creation
- Add migration for TTL policy

**SQL Partitioning**:
```sql
-- Create partitioned table
CREATE TABLE predictions (
    id BIGSERIAL,
    prediction_uuid VARCHAR(50),
    model_version VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL,
    -- other columns
) PARTITION BY RANGE (created_at);

-- Create monthly partitions
CREATE TABLE predictions_2026_01 PARTITION OF predictions
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

-- Add index for efficient queries
CREATE INDEX idx_predictions_model_time 
    ON predictions (model_version, created_at DESC);
```

### 3.2 Add Slice/Fairness Monitoring

**Problem**: No segment-level monitoring for demographics or business slices.

**Solution**: 
- Add slice-specific metrics
- Track TPR/FPR per segment
- Add fairness alerts

**Files to Modify**:
- `model_api/app/db/models.py` - Add SliceMetric model
- `monitoring/slice_monitor.py` - New module
- Frontend: Add slice dashboard

**Database Model**:
```python
class SliceMetric(Base):
    """Per-segment model metrics"""
    __tablename__ = "slice_metrics"
    
    id = Column(Integer, primary_key=True)
    slice_name = Column(String(100), nullable=False)  # e.g., "region", "user_type"
    slice_value = Column(String(100), nullable=False)  # e.g., "US", "premium"
    
    # Metrics for this slice
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1 = Column(Float)
    tpr = Column(Float)  # True Positive Rate
    fpr = Column(Float)  # False Positive Rate
    
    # Metadata
    model_version = Column(String(50))
    sample_size = Column(Integer)
    timestamp = Column(DateTime, default=datetime.utcnow)
```

### 3.3 Frontend Enhancement

**Improvements**:
1. **Slice Dashboard**: Add tab for slice-level metrics
2. **Alert Drill-Down**: "Why Alerted?" panel showing PromQL + samples
3. **Playground**: Test payloads and see feature drift contribution

**Files to Modify**:
- `frontend/src/app/dashboard/page.tsx` - Add slice tab
- `frontend/src/components/AlertDrillDown.tsx` - New component
- `frontend/src/components/PredictionPlayground.tsx` - Enhanced component

---

## Priority 4: Security & SLO Documentation

### 4.1 Container Hardening

**Problem**: Containers run as root, mutable FS, broad capabilities.

**Solution**:
- Run as non-root user
- Read-only root filesystem
- Drop Linux capabilities
- Add security context to Kubernetes manifests

**Files to Modify**:
- `model_api/Dockerfile` - Add USER directive
- `monitoring/Dockerfile` - Add USER directive
- `frontend/Dockerfile` - Add USER directive
- `kubernetes/*-deployment.yaml` - Add security context

**Dockerfile Changes**:
```dockerfile
# Create non-root user
RUN addgroup -g 1000 appgroup && \
    adduser -u 1000 -G appgroup -s /bin/sh -D appuser

# Set ownership
RUN chown -R appuser:appgroup /app

# Switch to non-root
USER appuser

# Make filesystem read-only
USER 1000
FSGroup: 1000
ReadOnlyRootFilesystem: true
```

### 4.2 SLO Error Budget Documentation

**Solution**: Document SLOs with error budget calculations.

**Files to Add**:
- `docs/SLO.md` - SLO documentation
- Update Grafana dashboard with SLO widgets

---

## Priority 5: Model Lifecycle

### 5.1 Canary Rollout Support

**Problem**: No progressive delivery protecting users from bad retrained models.

**Solution**: Add Argo Rollouts integration with Prometheus analysis.

**Files to Add**:
- `kubernetes/rollout.yaml` - Argo Rollouts manifest
- `kubernetes/analysis-template.yaml` - Analysis template

**Architecture**:
```mermaid
graph LR
    A[Argo Rollouts Controller] --> B[Canary Deployment]
    B --> C{Analysis}
    C -->|Pass| D[Promote to 100%]
    C -->|Fail| E[Rollback]
    C -->|Prometheus| F[Query SLOs]
```

---

## Implementation Order

| Phase | Items | Effort |
|-------|-------|--------|
| **Phase 1** | 1.1, 1.2, 1.3 | 2-3 days |
| **Phase 2** | 2.1, 2.2, 2.3 | 3-4 days |
| **Phase 3** | 3.1, 3.2, 3.3 | 3-4 days |
| **Phase 4** | 4.1, 4.2 | 1-2 days |
| **Phase 5** | 5.1 | 2-3 days |

**Total Estimated Effort**: 11-16 days

---

## Files Summary

### New Files to Create
- `monitoring/drift_detector.py` - Multi-test drift detection
- `monitoring/online_drift_detector.py` - River integration
- `monitoring/slice_monitor.py` - Slice-level monitoring
- `docs/SLO.md` - SLO documentation
- `kubernetes/rollout.yaml` - Argo Rollouts
- `kubernetes/analysis-template.yaml` - Analysis template
- `frontend/src/components/AlertDrillDown.tsx` - Alert detail view

### Files to Modify
- `monitoring/evidently_job.py`
- `monitoring/metrics_utils.py`
- `prometheus/prometheus.yml`
- `prometheus/rules.yml`
- `alertmanager/alertmanager.yml`
- `model_api/app/main.py`
- `model_api/app/observability.py`
- `model_api/app/db/models.py`
- `model_api/Dockerfile`
- `monitoring/Dockerfile`
- `frontend/Dockerfile`
- `docker-compose.yml`
- `frontend/src/app/dashboard/page.tsx`

---

## Success Metrics

After implementation, the platform should achieve:

1. **Reliability**: SLO burn-rate alerts that reduce false positives by 60%
2. **Detection**: 95% of drift scenarios caught by multi-test approach
3. **Observability**: Full request tracing from API to database
4. **Performance**: p99 latency accurately measured with histograms
5. **Compliance**: Slice-level fairness monitoring for regulated domains
6. **Security**: Zero root containers in production

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Breaking changes in Prometheus | Test in staging first |
| Performance overhead of tracing |采样率控制 (start with 10%) |
| Cardinality explosion | Add label budget alerts |
| Complexity in drift detection | Start with KS test only, add others incrementally |

---

*Document Version: 1.0*
*Last Updated: 2026-03-12*
