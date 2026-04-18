---
name: darpan-reflection-patterns
description: Guidelines and patterns for implementing model reflection (drift) detection and distortion analysis in the Darpan platform. Use when modifying monitoring jobs, implementing new drift tests, or configuring thresholds (mirror limits). 
---

# Darpan Reflection Patterns

This skill defines the technical implementation of "Reflection" within the Darpan platform. Reflection is our term for ML model monitoring and drift detection.

## Core Concepts

- **Reflection**: The process of observing a model's performance and data distribution over time.
- **Distortion**: Our term for "Drift". When the mirror (model) no longer accurately reflects the reality (data).
- **Mirror Limits**: Thresholds that, when exceeded by distortion scores, trigger alerts.

## Implementation Guidelines

### 1. Distortion Detection (Drift)
Always use Evidently AI's `Report` and `TestSuite` classes for batch reflection.

```python
from evidently.report import Report
from evidently.metric_preset import DataDriftPreset, TargetDriftPreset

def run_reflection(reference_data, current_data):
    reflection_report = Report(metrics=[
        DataDriftPreset(),
        TargetDriftPreset(),
    ])
    reflection_report.run(reference_data=reference_data, current_data=current_data)
    return reflection_report
```

### 2. Online Reflection (Streaming)
For real-time distortion detection, use the `river` library with `ADWIN` or `DDM` detectors.

```python
from river import drift

# Initialize the detector
distortion_detector = drift.ADWIN()

# Update with new observations
for val in stream:
     distortion_detector.update(val)
     if distortion_detector.drift_detected:
         print("Critical Distortion Detected!")
```

### 3. Metric Naming
All Prometheus metrics should follow the Darpan naming convention:
- `darpan_reflection_distortion_score`: The current KS/Chi2 score.
- `darpan_reflection_mirror_limit_exceeded`: Binary gauge for alerts.
- `darpan_reflection_latency_ms`: Time taken for the reflection job.

## Quality Standards
- **Reflexive Precision**: Every feature must have a defined distortion test (KS for numerical, Chi-Squared for categorical).
- **Mirror Clarity**: Reports must be generated in both JSON (for the API) and HTML (for the UI).
- **Threshold Integrity**: "Mirror Limits" must be validated against historical variance before being set in production.
