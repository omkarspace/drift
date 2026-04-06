# Drift SDK

Python client for [Drift](https://driftmonitoring.io) - the open-source ML model monitoring platform.

## Installation

```bash
pip install drift-sdk
```

For ML framework integrations:

```bash
pip install drift-sdk[integrations]
```

## Quick Start

```python
from drift_sdk import DriftClient

# Initialize client
client = DriftClient(
    api_url="http://localhost:8000",
    model_id="my-churn-model"
)

# Log a prediction (3 lines!)
client.log_prediction(
    features={"age": 34, "balance": 1200, "tenure": 12},
    prediction=1  # 1 = churn, 0 = no churn
)

# Or with confidence
client.log_prediction(
    features={"age": 34, "balance": 1200},
    prediction=1,
    confidence=0.87
)
```

## Framework Wrapping

Automatically log predictions by wrapping your model:

```python
from drift_sdk import DriftClient
from sklearn.linear_model import LogisticRegression

# Train a model
model = LogisticRegression()
model.fit(X_train, y_train)

# Wrap it
client = DriftClient(api_url="http://localhost:8000", model_id="my-model")
wrapped_model = client.wrap(model)

# Predictions are automatically logged!
y_pred = wrapped_model.predict(X_test)
```

## Supported Frameworks

- scikit-learn
- XGBoost
- LightGBM
- PyTorch
- HuggingFace Transformers

## Explainability (Coming Soon)

SHAP-based feature importance is coming soon. Stay tuned!

## Decorator Usage

```python
from drift_sdk import monitor

@monitor(api_url="http://localhost:8000", model_id="fraud-detector")
def predict(features):
    return model.predict(features)

# Each call is automatically logged
result = predict({"amount": 500, "merchant": "amazon"})
```

## Configuration

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `api_url` | str | "http://localhost:8000" | Drift API URL |
| `model_id` | str | "default" | Model identifier |
| `api_key` | str | None | Optional API key |
| `async_mode` | bool | True | Background async logging |
| `batch_size` | int | 50 | Predictions per batch |
| `flush_interval` | float | 5.0 | Seconds before flush |

## LLM Monitoring

```python
from drift_sdk import DriftClient

client = DriftClient(api_url="http://localhost:8000", model_id="gpt4-cs")

client.log_llm(
    prompt="How do I reset my password?",
    response="To reset your password, click...",
    provider="openai",
    prompt_tokens=15,
    completion_tokens=45,
    latency_ms=450,
    cost_usd=0.002
)
```

## Fallback Mode

If the Drift API is unreachable, predictions are saved locally to CSV and can be synced later:

```python
client = DriftClient(
    api_url="http://localhost:8000",
    model_id="my-model",
    fallback_dir="~/.drift"  # default location
)
```

## License

MIT License - see [LICENSE](LICENSE) for details.