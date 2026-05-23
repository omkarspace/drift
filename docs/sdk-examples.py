"""
Darpan SDK Examples

This file demonstrates common use cases for the Darpan SDK.
Run these after starting the API with `docker compose up`.
"""

# ============================================================
# EXAMPLE 1: Basic Usage with DarpanMirror
# ============================================================
"""
from darpan_sdk import DarpanMirror

# Initialize the client
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="churn-prediction-v2"
)

# Log a reflection (prediction + features)
reflection_id = mirror.log_reflection(
    features={"age": 35, "tenure": 24, "contract": "monthly"},
    prediction={"class": "churn", "probability": 0.85},
    actual={"class": "churn"}  # Optional, known at log time
)
print(f"Logged reflection: {reflection_id}")
"""


# ============================================================
# EXAMPLE 2: Zero-Config Auto-Patch
# ============================================================
"""
import darpan

# Initialize with auto-patching - monitors sklearn/PyTorch automatically!
mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    pii_scrubbing=True,
    otel_enabled=True
)

# All sklearn/PyTorch model calls are now automatically monitored!
# No code changes needed for existing code.
"""


# ============================================================
# EXAMPLE 3: PII Scrubbing
# ============================================================
"""
from darpan_sdk.pii import PIIScrubber

scrubber = PIIScrubber()

# Detect PII
text = "Contact john.doe@example.com or call 555-123-4567"
findings = scrubber.detect_pii(text)
print(f"Found {len(findings)} PII instances")

# Scrub PII
scrubbed = scrubber.scrub_text(text)
print(scrubbed)  # "Contact [REDACTED] or call [REDACTED]"

# Scrub dict features
clean_features = scrubber.scrub_dict({
    "email": "john@example.com",
    "age": 34,
    "phone": "555-123-4567",
})
print(clean_features)  # {"email": "[REDACTED]", "age": 34, "phone": "[REDACTED]"}
"""


# ============================================================
# EXAMPLE 4: OpenTelemetry Integration
# ============================================================
"""
import darpan

# Enable full OpenTelemetry tracing
mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    otel_enabled=True,
    otel_endpoint="http://localhost:4317"
)

# All operations now emit spans to your OTel collector!
# View in Jaeger/Prometheus/Grafana.
"""


# ============================================================
# EXAMPLE 5: LLM Reflexive Prompt Logging
# ============================================================
"""
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="gpt4-monitor")

# Log an LLM call
result = mirror.log_reflexive_prompt(
    prompt="What is the capital of France?",
    response="The capital of France is Paris.",
    provider="openai",
    prompt_tokens=10,
    completion_tokens=8,
    latency_ms=320,
    cost_usd=0.0015,
)
print(f"Logged LLM call: {result}")
"""


# ============================================================
# EXAMPLE 6: What-If Sandbox (Backend API)
# ============================================================
"""
import requests

# Predict drift before deploying new model
response = requests.post(
    "http://localhost:8000/api/v1/what-if/simulate",
    json={
        "baseline_data": [...],
        "new_data": [...],
        "model_id": "churn-prediction-v2"
    }
)
whatif = response.json()
print(f"Predicted drift: {whatif['predicted_drift']:.2%}")
"""


# ============================================================
# EXAMPLE 7: Multi-Provider LLM Bridge
# ============================================================
"""
from darpan_sdk import DarpanMirror
from darpan_sdk.fidelity import LinguisticFidelityBridge

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="multi-llm")
bridge = LinguisticFidelityBridge(mirror)

# OpenAI
bridge.log_openai(
    model_id="gpt-4",
    prompt="What is the return policy?",
    response=openai_response,
    latency_ms=320,
)

# Anthropic
bridge.log_anthropic(
    model_id="claude-3",
    prompt="Summarize this text",
    message=anthropic_message,
    latency_ms=450,
)
"""


# ============================================================
# EXAMPLE 8: Batch Logging
# ============================================================
"""
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="batch-model")

# Log many predictions (queued in background thread)
for i in range(1000):
    mirror.log_reflection(
        features={"feature": i},
        prediction=i % 2,
    )

# Flush and close
mirror.close()
print("Logged 1000 reflections")
"""


# ============================================================
# EXAMPLE 9: Model Wrapping
# ============================================================
"""
from darpan_sdk import DarpanMirror
from sklearn.linear_model import LogisticRegression

# Your trained model
model = LogisticRegression()
model.fit(X_train, y_train)

# Wrap it for auto-monitoring
mirror = DarpanMirror(api_url="http://localhost:8000", model_id="production-model")
wrapped_model = mirror.wrap(model)

# Every predict() call is automatically logged
predictions = wrapped_model.predict(X_test)
"""


# ============================================================
# EXAMPLE 10: Error Handling with Fallback
# ============================================================
"""
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="resilient-model",
    fallback_dir="~/.darpan/backup",  # Local CSV fallback
)

try:
    mirror.log_reflection(features={"x": 1}, prediction=1)
except Exception as e:
    # If API is unreachable, reflection is saved locally
    # and will be retried on the next call
    print(f"Warning: {e}")
"""


# ============================================================
# EXAMPLE 11: Context Manager
# ============================================================
"""
from darpan_sdk import DarpanMirror

with DarpanMirror(
    api_url="http://localhost:8000",
    model_id="temp-model"
) as mirror:
    mirror.log_reflection(features={"x": 1}, prediction=1)
# Automatically flushed on exit
"""
