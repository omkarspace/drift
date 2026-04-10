# Darpan (दर्पण) SDK
### The Reflexive Observer's Python Client

Python client for [Darpan](https://darpan-mirror.io) - the premium, high-fidelity ML model observability platform. Darpan acts as a "Mirror" for your production models, capturing every "Reflection" (prediction) with absolute transparency.

## Installation

```bash
pip install darpan-sdk
```

For advanced ML framework integrations (Sklearn, PyTorch, TRANSFORMERS):

```bash
pip install darpan-sdk[integrations]
```

## Quick Start: The Mirror Reflection

```python
from darpan_sdk import DarpanMirror

# Initialize your Mirror
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="high-fidelity-churn-analysis"
)

# Capture a Reflection (Previously 'Log Prediction')
mirror.log_reflection(
    features={"age": 34, "balance": 1200, "tenure": 12},
    reflection=1  # 1 = churn, 0 = no churn
)

# Capture with Confidence Score
mirror.log_reflection(
    features={"age": 34, "balance": 1200},
    reflection=1,
    confidence=0.87
)
```

## Mirror Wrapping (Framework Integration)

Automatically capture reflections by wrapping your model in a Mirror Differential wrapper:

```python
from darpan_sdk import DarpanMirror
from sklearn.linear_model import LogisticRegression

# Train your model
model = LogisticRegression()
model.fit(X_train, y_train)

# Wrap it in Darpan
mirror = DarpanMirror(api_url="http://localhost:8000", model_id="production-model")
wrapped_model = mirror.wrap(model)

# Reflections are automatically observed and mirrored!
y_reflection = wrapped_model.predict(X_test)
```

## Supported Observability Frames

- **Scikit-learn**: `SklearnMirrorWrapper`
- **XGBoost**: `XGBoostMirrorWrapper`
- **PyTorch**: `PyTorchMirrorWrapper`
- **HuggingFace**: `HuggingFaceMirrorWrapper`

## Reflexive Decorators

```python
from darpan_sdk import monitor

@monitor(api_url="http://localhost:8000", model_id="reflexive-fraud-detector")
def observe_transaction(features):
    return model.predict(features)

# Each call is automatically mirrored to the observer
result = observe_transaction({"amount": 500, "merchant": "global-reflect"})
```

## Configuration Matrix

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `api_url` | str | "http://localhost:8000" | Darpan API Connectivity URL |
| `model_id` | str | "default" | Mirror Frame Identifier |
| `api_key` | str | None | Secure Reflection Key |
| `async_mode` | bool | True | Non-blocking async reflections |
| `batch_size` | int | 50 | Reflections per batch |
| `flush_interval` | float | 5.0 | Reflection sync interval (seconds) |

## LLM & Generative Reflection (Transmissions)

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="gpt4-reflex-observer")

mirror.log_transmission(
    prompt="How do I observe my own state?",
    response="Through the Darpan Mirror...",
    provider="openai",
    prompt_tokens=15,
    completion_tokens=45,
    latency_ms=450,
    cost_usd=0.002
)
```

## High-Availability (Local Mirror)

If the Darpan Mirror API is unreachable, reflections are saved to a local "Shadow Mirror" folder and synced automatically when connectivity returns:

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="critical-path-model",
    fallback_dir="~/.darpan"  # Default Shadow Mirror location
)
```

## License

MIT License - The Spirit of Open Observability. See [LICENSE](LICENSE) for details.