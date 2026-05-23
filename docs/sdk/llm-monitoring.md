# LLM Monitoring

Darpan provides LLM observability including PII scrubbing, cost tracking, latency monitoring, and provider-agnostic logging via the `LinguisticFidelityBridge`.

## Reflexive Prompt Logging

Log LLM calls to monitor usage:

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="gpt4-monitor"
)

mirror.log_reflexive_prompt(
    prompt="What is machine learning?",
    response="Machine learning is a subset of artificial intelligence...",
    provider="openai",
    prompt_tokens=15,
    completion_tokens=120,
    latency_ms=450,
    cost_usd=0.0025
)
```

## PII Scrubbing

PII scrubbing happens in the SDK layer **before** data leaves the user's environment. This simplifies GDPR/SOC2 compliance.

### Enabled by Default

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="pii-model",
    pii_scrubbing=True  # Default: enabled
)
```

### Configure Scrubbing Rules

Custom PII patterns can be passed to `DarpanMirror`:

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="custom-pii",
    pii_scrubbing=True,
    pii_custom_patterns={
        "employee_id": r"\bEMP\d{6}\b",
        "project_code": r"\bPRJ-\d{4}\b",
    }
)
```

For advanced use, use `PIIScrubber` directly:

```python
from darpan_sdk.pii import PIIScrubber

scrubber = PIIScrubber(
    custom_patterns={
        "employee_id": r"\bEMP\d{6}\b",
    },
    replacement="[REDACTED]"
)

# Detect PII in text
findings = scrubber.detect_pii("Contact john@example.com or EMP123456")
print(findings)
# [{"type": "email", "match": "john@example.com", ...},
#  {"type": "employee_id", "match": "EMP123456", ...}]
```

### Example

```python
# Before scrubbing
prompt = "My email is john@example.com and phone is 555-1234"

# After scrubbing (sent to API)
# "My email is [REDACTED] and phone is [REDACTED]"

mirror.log_reflexive_prompt(
    prompt=prompt,  # Automatically scrubbed
    response="Response here",
    provider="openai",
)
```

## Cost Tracking

```python
mirror.log_reflexive_prompt(
    prompt="Long prompt...",
    response="Long response...",
    provider="openai",
    prompt_tokens=1000,
    completion_tokens=500,
    cost_usd=0.03,
)
```

## Latency Monitoring

```python
mirror.log_reflexive_prompt(
    prompt="Query",
    response="Response",
    provider="openai",
    latency_ms=450,
)
```

## Provider-Agnostic Bridge

For production apps using multiple LLM providers, use `LinguisticFidelityBridge` to normalize responses:

```python
from darpan_sdk import DarpanMirror
from darpan_sdk.fidelity import LinguisticFidelityBridge

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="multi-llm")
bridge = LinguisticFidelityBridge(mirror)

# OpenAI
bridge.log_openai(
    model_id="gpt-4",
    prompt="Explain quantum computing",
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

# Google Gemini
bridge.log_gemini(
    model_id="gemini-pro",
    prompt="Translate to French",
    response=gemini_response,
    latency_ms=280,
)
```

Each method extracts usage tokens and estimates cost from provider-specific response formats automatically.

## Supported Providers

| Provider | Support |
|----------|---------|
| OpenAI | Full (via `LinguisticFidelityBridge.log_openai`) |
| Anthropic | Full (via `LinguisticFidelityBridge.log_anthropic`) |
| Google Gemini | Full (via `LinguisticFidelityBridge.log_gemini`) |
| HuggingFace | Auto-patched via `darpan.init()` |
| Custom/Local | Basic (`log_reflexive_prompt` with `provider="custom"`) |

## Best Practices

1. **Always enable PII scrubbing** for production
2. **Track cost per request** for budget management
3. **Set latency thresholds** for SLA monitoring (via the backend alerts API)
4. **Use the bridge** for multi-provider normalization

## Integration Example

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    pii_scrubbing=True,
)

# Wrap your LLM client
class MonitoredLLM:
    def __init__(self, client, mirror):
        self.client = client
        self.mirror = mirror

    def generate(self, prompt):
        import time
        start = time.time()
        response = self.client.generate(prompt)
        latency_ms = (time.time() - start) * 1000

        self.mirror.log_reflexive_prompt(
            prompt=prompt,
            response=response,
            latency_ms=latency_ms,
            provider=self.client.provider
        )
        return response

# Usage
llm = MonitoredLLM(openai_client, mirror)
result = llm.generate("Hello!")
```
