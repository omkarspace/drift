# Darpan Quick Start Guide

## 5-Minute Setup

### 1. Start the Platform

```bash
# Clone and start with Docker
git clone https://github.com/darpan-ai/darpan.git
cd darpan
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d
```

The API runs at `http://localhost:8000`, Frontend at `http://localhost:3000`

### 2. Install the SDK

```bash
pip install darpan-sdk
```

### 3. Initialize and Log Data

```python
import darpan

# Initialize with auto-patching
mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="churn-prediction-v2"
)

# Log predictions - monitoring starts automatically!
mirror.log_reflection(
    prediction={"class": "churn", "probability": 0.85},
    features={"age": 35, "tenure": 24, "contract": "monthly"},
    actual={"class": "churn"}  # Optional
)
```

### 4. Check Drift

Query drift via the backend API:

```bash
curl http://localhost:8000/api/v1/models/churn-prediction-v2/drift
```

---

## Core Concepts

### Reflections
A reflection is a single prediction + actual outcome pair.

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")

mirror.log_reflection(
    features={"feature1": "value1", "feature2": "value2"},
    prediction={"class": "churn", "probability": 0.85},
    actual={"class": "churn"}
)
```

### Drift Detection
Darpan automatically calculates drift scores and alerts when thresholds are exceeded.

- **Info** (0-10%): Normal variation
- **Warning** (10-20%): Watch closely
- **Critical** (20%+): Take action

### Quality Monitoring
Track accuracy, precision, recall, latency, and more via the backend API and dashboard.

---

## Common Use Cases

### Binary Classification

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="churn-model")

for customer in customers:
    prediction = model.predict(customer.features)
    mirror.log_reflection(
        features=customer.features,
        prediction={"churn": prediction > 0.5, "probability": float(prediction)},
        actual={"churn": customer.actual_churn}
    )
```

### LLM Quality Monitoring

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="llm-model")

mirror.log_reflexive_prompt(
    prompt="What is the return policy?",
    response="You can return items within 30 days.",
    provider="openai",
    prompt_tokens=15,
    completion_tokens=120,
)
```

---

## Configuration Options

### Environment Variables

```python
import darpan

mirror = darpan.init(
    api_url="http://localhost:8000",
    api_key="dk_your_key",
    model_id="my-model",
    pii_scrubbing=True,  # Auto-scrub PII
    otel_enabled=True    # Send traces to OTEL
)
```

---

## Troubleshooting

### "Connection refused"
- Check API is running: `curl http://localhost:8000/health`
- Check DATABASE_URL and REDIS_URL

### "401 Unauthorized"
- Create an API key via the frontend at `http://localhost:3000/settings`

### "ModuleNotFoundError: No module named 'darpan'"
- Reinstall: `pip install darpan-sdk --upgrade`

### High drift scores
- Ensure baseline data is representative
- Check for data pipeline issues
- Adjust thresholds in alert rules

---

## Next Steps

1. **Read the API Reference** (`docs/api-reference.md`)
2. **Explore the Dashboard** (`http://localhost:3000/dashboard`)
3. **Set up alerts** (`http://localhost:3000/alerts/rules`)
4. **Configure webhooks** (`http://localhost:3000/settings`)
5. **Deploy to production** (`docker-compose.prod.yml`)
