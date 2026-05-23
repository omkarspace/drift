# Darpan vs Competitors

## Quick Comparison

| Feature | Darpan | Evidently AI | Arize | Fiddler |
|---------|--------|--------------|-------|---------|
| **PII Scrubbing** | ✅ Built-in | ❌ | ❌ | ❌ |
| **Zero-config SDK** | ✅ `darpan.init()` | ⚠️ Manual | ⚠️ Manual | ⚠️ Manual |
| **OpenTelemetry** | ✅ Native | ❌ | ⚠️ Partial | ❌ |
| **What-If Sandbox** | ✅ API | ❌ | ⚠️ UI only | ⚠️ UI only |
| **Self-Hosted** | ✅ Free | 💰 $600/mo | 💰 $500/mo | 💰 $800/mo |

## Why Darpan?

### 1. **PII Scrubbing Built-in**
```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(pii_scrubbing=True)  # SOC2 compliant automatically
```
Evidently/Arize require manual implementation.

### 2. **Zero-Config Auto-Patch**
```python
import darpan
darpan.init()  # Auto-patches sklearn, PyTorch, OpenAI
```
Others require 50+ lines of manual instrumentation.

### 3. **OpenTelemetry Native**
```python
mirror = DarpanMirror(otel_enabled=True, otel_endpoint="http://localhost:4317")
```
Full distributed tracing with zero extra code.

### 4. **What-If Sandbox (Backend API)**
```
POST /api/v1/what-if/simulate - Predict drift risk before deployment
```
No competitor offers this as a programmatic API.

### 5. **LLM Monitoring**
```python
mirror.log_reflexive_prompt(
    prompt=..., response=...,
    provider="openai", cost_usd=0.002
)
```
Native LLM quality assessment without external tools.

## Price Comparison

| Plan | Darpan | Evidently | Arize |
|------|--------|-----------|-------|
| Self-hosted | **Free** | $600/mo | $500/mo |
| Cloud | Free tier | $99/mo | $129/mo |
| Enterprise | Custom | $2000+/mo | $3000+/mo |

## Feature Matrix

### Drift Detection
| Feature | Darpan | Evidently | Arize |
|---------|--------|-----------|-------|
| Population Drift | ✅ | ✅ | ✅ |
| Feature Drift | ✅ | ✅ | ✅ |
| Prediction Drift | ✅ | ✅ | ✅ |
| Concept Drift | ✅ | ❌ | ✅ |
| Multi-model | ✅ | ✅ | ✅ |
| Real-time | ✅ | ✅ | ✅ |

### Quality Monitoring
| Feature | Darpan | Evidently | Arize |
|---------|--------|-----------|-------|
| Accuracy Tracking | ✅ | ✅ | ✅ |
| Precision/Recall | ✅ | ✅ | ✅ |
| Latency Metrics | ✅ | ✅ | ✅ |
| LLM Quality | ✅ | ❌ | ❌ |
| RAG Metrics | ✅ | ❌ | ⚠️ |

### Integrations
| Feature | Darpan | Evidently | Arize |
|---------|--------|-----------|-------|
| Python SDK | ✅ | ✅ | ✅ |
| OpenTelemetry | ✅ | ❌ | ⚠️ |
| Slack | ✅ | ✅ | ✅ |
| PagerDuty | ✅ | ✅ | ✅ |
| Kubernetes | ✅ | ❌ | ✅ |

## Migration from Evidently

```python
# Evidently
from evidently.dashboard import Dashboard
dashboard = Dashboard(metrics=[...])

# Darpan
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")
mirror.log_reflection(features=..., prediction=..., actual=...)
```

## Getting Started

```bash
# 1. Install
pip install darpan-sdk

# 2. Initialize
import darpan
mirror = darpan.init(api_url="http://localhost:8000", model_id="my-model")

# 3. Log predictions
mirror.log_reflection(
    features={"age": 35},
    prediction={"class": "churn"},
    actual={"class": "churn"}
)
```

## Summary

Darpan wins on:
- ✅ PII compliance (built-in)
- ✅ Zero-config setup
- ✅ Self-hosted price
- ✅ Modern UX (Cmd+K, dark theme)
