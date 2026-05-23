# SDK Quick Start

The darpan-sdk is the Python client for Darpan ML Observability. It captures every model prediction ("Reflection") and sends it to the backend for drift detection.

## Installation

### Basic Installation
```bash
pip install darpan-sdk
```

### With ML Framework Integrations
```bash
pip install darpan-sdk[integrations]
```

Installs optional dependencies for Sklearn, XGBoost, PyTorch, and HuggingFace integration wrappers.

## Quick Start

### 1. Initialize the Mirror

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="high-fidelity-churn-analysis"
)
```

### 2. Capture a Reflection

```python
# Simple reflection
mirror.log_reflection(
    features={"age": 34, "balance": 1200, "tenure": 12},
    prediction=1  # 1 = churn, 0 = no churn
)

# With confidence score
mirror.log_reflection(
    features={"age": 34, "balance": 1200},
    prediction=1,
    confidence=0.87,
    actual=0,                    # optional: ground truth
    metadata={"source": "batch"},  # optional: arbitrary metadata
    pii_scrub=True                 # optional: override PII setting
)
```

### 3. LLM Monitoring (Reflexive Prompts)

```python
mirror.log_reflexive_prompt(
    prompt="What is the user's email?",
    response="The user's email is john@example.com",
    provider="openai",
    prompt_tokens=15,
    completion_tokens=45,
    latency_ms=450,
    cost_usd=0.002,
    session_id="sess_abc",       # optional
    metadata={"env": "prod"},     # optional
    user_feedback="good",         # optional
    flagged=False                 # optional
)
# PII is automatically scrubbed - "john@example.com" becomes "[REDACTED]"
```

### 4. PII Scrubbing (Enabled by Default)

PII is scrubbed **before** data leaves your infrastructure:

```python
# PII is automatically scrubbed from features
mirror.log_reflection(
    features={
        "email": "john@example.com",    # → "[REDACTED]"
        "phone": "555-123-4567",       # → "[REDACTED]"
        "age": 34                      # → kept (not PII)
    },
    prediction=1
)

# Disable PII scrubbing if needed
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="model",
    pii_scrubbing=False
)
```

## Model Wrapping

Automatically capture reflections by wrapping your model:

```python
from darpan_sdk import DarpanMirror
from sklearn.linear_model import LogisticRegression

# Your trained model
model = LogisticRegression()
model.fit(X_train, y_train)

# Wrap it in Darpan
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="production-model"
)
wrapped_model = mirror.wrap(model)

# Predictions are automatically monitored!
predictions = wrapped_model.predict(X_test)
```

The `wrap()` method returns a `MirroredModel` proxy that logs reflections on every `predict()` call. Works with scikit-learn, XGBoost, PyTorch, HuggingFace, and other models with a `.predict()` method.

## Zero-Config Auto-Patch

For auto-instrumentation without wrapping, use `darpan.init()`:

```python
from darpan_sdk import Darpan, init

# Option A: Module-level init
mirror = init(
    api_url="http://localhost:8000",
    model_id="fraud-detector",
    auto_patch=True,
    pii_scrubbing=True
)

# Option B: Static convenience class
mirror = Darpan.init(
    api_url="http://localhost:8000",
    model_id="fraud-detector"
)
```

Auto-patches supported libraries: sklearn, XGBoost, PyTorch. OpenAI and LangChain patching are partial (legacy API). Anthropic patching is a stub (not yet implemented).

## Decorators

Use the `@monitor` decorator for per-function automatic logging:

```python
from darpan_sdk.decorators import monitor

@monitor(api_url="http://localhost:8000", model_id="fraud-detector")
def predict_transaction(features):
    return model.predict(features)

result = predict_transaction({"amount": 500, "merchant": "global-retail"})
```

## High-Availability Mode

If the API is unreachable, reflections are saved locally to a CSV fallback file:

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="critical-model",
    fallback_dir="~/.darpan"
)
```

Note: The CSV fallback is write-only. Auto-replay of cached reflections on reconnect is planned but not yet implemented.

## Configuration

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `api_url` | str | `"http://localhost:8000"` | API endpoint |
| `model_id` | str | `"default"` | Model identifier |
| `api_key` | str | `None` | Authentication key |
| `async_mode` | bool | `True` | Non-blocking calls via background thread |
| `batch_size` | int | `50` | Reflections per batch before send |
| `flush_interval` | float | `5.0` | Max seconds before flushing batch |
| `fallback_dir` | str | `"~/.darpan"` | Offline CSV storage directory |
| `pii_scrubbing` | bool | `True` | Enable PII scrubbing |
| `pii_custom_patterns` | dict | `None` | Extra PII regex patterns |
| `otel_enabled` | bool | `False` | Enable OpenTelemetry tracing (requires `otel_endpoint`) |
| `otel_endpoint` | str | `None` | OTel collector endpoint (required when `otel_enabled=True`) |

## Next Steps

- [Advanced Usage](advanced.md) - Async mode, batching, custom configs
- [LLM Monitoring](llm-monitoring.md) - PII scrubbing, reflexive prompts
- [Configuration](configuration.md) - Environment variables
