# Service Level Objectives (SLO) Documentation

## Overview

This document defines the Service Level Objectives for the AI Model Performance Monitoring Platform. SLOs help us maintain reliability while iterating quickly on model improvements.

## Core SLOs

### 1. Prediction API Availability

| Metric | SLO | Error Budget |
|-------|-----|--------------|
| **Availability** | 99.9% | 0.1% per month |
| **Measurement** | `sum(rate(model_requests_total{status!="error"})) / sum(rate(model_requests_total))` | |
| **Burn Rate Alert (Fast)** | >10%/hour | Critical - Page immediately |
| **Burn Rate Alert (Slow)** | >1%/day | Warning - Track in dashboard |

**Error Budget Calculation:**
- Monthly: 43.8 minutes of allowed downtime
- Weekly: ~10 minutes
- Daily: ~86 seconds

### 2. Prediction Latency (P99)

| Metric | SLO | Error Budget |
|-------|-----|--------------|
| **P99 Latency** | < 1 second | 0.1% of requests |
| **Measurement** | `histogram_quantile(0.99, rate(model_request_latency_seconds_bucket[5m]))` | |
| **Alert Threshold** | > 1 second for 5 minutes | Critical |

**Latency Buckets:**
```
[0.01s, 0.025s, 0.05s, 0.1s, 0.25s, 0.5s, 1.0s, 2.5s, 5.0s, 10.0s]
```

### 3. Model Accuracy

| Metric | SLO | Error Budget |
|-------|-----|--------------|
| **Accuracy** | > 85% | 15% degradation allowed |
| **Precision** | > 80% | 20% degradation |
| **Recall** | > 80% | 20% degradation |
| **F1 Score** | > 80% | 20% degradation |

**Alert Thresholds:**
- Critical: Accuracy < 70%
- Warning: Accuracy < 85%

### 4. Data Drift

| Metric | SLO | Error Budget |
|-------|-----|--------------|
| **Data Drift** | < 30% of features | 30% allowed drift |
| **Prediction Drift** | < 30% | 30% allowed |
| **Feature Drift** | < 50% per feature | |

**Alert Thresholds:**
- Critical: Data drift > 60%
- Warning: Data drift > 30%

### 5. Concept Drift (Online)

| Metric | SLO | Error Budget |
|-------|-----|--------------|
| **Online Drift Events** | < 2 per day | Per detector |
| **Detection Method** | ADWIN, DDM, EDDM | Consensus |

## Error Budget Consumption

### How to Calculate

```
Error Budget Used = (1 - Actual SLO) / (1 - Target SLO) × Time Elapsed
```

### Example (Availability)

- Target: 99.9% (0.1% error budget)
- After 15 days: 99.5% actual → (0.5 / 0.1) × (15/30) = 250% ⚠️

### Burn Rate Calculation

```promql
# Fast burn rate (1 hour window)
sum(rate(model_requests_total{status="error"}[1h])) 
/ sum(rate(model_requests_total[1h]))

# Slow burn rate (24 hour window)
sum(rate(model_requests_total{status="error"}[24h])) 
/ sum(rate(model_requests_total[24h]))
```

## Alerting Rules

### Priority Matrix

| Severity | Condition | Response Time |
|----------|-----------|----------------|
| **Critical** | SLO breach + fast burn | < 15 minutes |
| **Warning** | SLO breach + slow burn | < 4 hours |
| **Info** | SLO at risk | Track only |

### Alert Routing

Alerts are grouped by:
- `model_id`
- `model_version`
- `environment`

Inhibition rules:
- Disable `LowAccuracy` when `HighDataDrift` is firing
- Disable latency alerts during deployment

## Error Budget Policies

### Consumption Guidelines

| Consumption | Action |
|------------|--------|
| < 50% | Normal operation |
| 50-75% | Increase vigilance, pause non-critical changes |
| 75-100% | Freeze model changes, focus on reliability |
| > 100% | Declare incident, emergency response |

### Refill Policy

- **Monthly reset**: Error budgets reset at the start of each calendar month
- **No carry-over**: Unused budget does not roll over
- **Quarterly review**: Review SLOs quarterly based on usage

## Implementation

### Prometheus Recording Rules

```yaml
groups:
  - name: slo_recording_rules
    rules:
      # Availability
      - record: slo:availability:ratio
        expr: |
          sum(rate(model_requests_total{status!="error"}[5m])) 
          / sum(rate(model_requests_total[5m]))
      
      # Error budget remaining
      - record: slo:error_budget:remaining
        expr: 1 - (1 - slo:availability:ratio) * 100
      
      # Burn rates
      - record: slo:burn_rate:1h
        expr: |
          sum(rate(model_requests_total{status="error"}[1h])) 
          / sum(rate(model_requests_total[1h]))
      
      - record: slo:burn_rate:24h
        expr: |
          sum(rate(model_requests_total{status="error"}[24h])) 
          / sum(rate(model_requests_total[24h]))
```

### Grafana Dashboard

The SLO dashboard includes:
- Error budget gauge (top)
- Burn rate graph (multi-window)
- SLO status indicators (green/yellow/red)
- Weekly consumption trend

## On-Call Runbook

### When Alert Fires

1. **Check the dashboard**: Is this a real issue or a false positive?
2. **Check recent deployments**: Any model changes correlate with the issue?
3. **Check data quality**: Is there data drift causing the problem?
4. **Assess severity**:
   - Critical: Start incident response
   - Warning: Monitor and prepare escalation

### Escalation

| Time | Action |
|------|--------|
| 0 min | Alert fires |
| 15 min | If critical, page on-call |
| 1 hour | Team lead notification |
| 4 hours | Engineering manager notification |

## Review Process

### Weekly

- Review burn rate trends
- Check for false positives
- Update alert thresholds if needed

### Monthly

- Review SLO achievement
- Calculate error budget consumption
- Plan for next month

### Quarterly

- Review SLO targets
- Adjust based on business needs
- Update documentation

## Related Documentation

- [Alerting Configuration](../alertmanager/alertmanager.yml)
- [Prometheus Rules](../prometheus/rules.yml)
- [Canary Deployments](../kubernetes/rollout.yaml)
- [Monitoring Architecture](../diagrams/architecture.mmd)
