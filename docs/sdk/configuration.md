# SDK Configuration

Complete configuration reference for the darpan-sdk.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DARPAN_API_URL` | `http://localhost:8000` | API endpoint |
| `DARPAN_API_KEY` | None | Authentication key |
| `DARPAN_MODEL_ID` | `default` | Default model ID |
| `DARPAN_ASYNC_MODE` | `true` | Enable async background thread |
| `DARPAN_BATCH_SIZE` | `50` | Batch size |
| `DARPAN_FLUSH_INTERVAL` | `5.0` | Flush interval (seconds) |
| `DARPAN_FALLBACK_DIR` | `~/.darpan` | Offline storage |
| `DARPAN_PII_SCRUBBING` | `true` | Enable PII scrubbing |

## Python Configuration

### Basic Configuration

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="my-model",
    api_key="your-api-key",
    async_mode=True,
    batch_size=100,
    flush_interval=5.0
)
```

### Full Configuration

```python
mirror = DarpanMirror(
    # Connection
    api_url="http://localhost:8000",
    api_key="your-api-key",

    # Model
    model_id="production-model",

    # Behavior
    async_mode=True,
    batch_size=50,
    flush_interval=5.0,

    # Storage
    fallback_dir="~/.darpan",

    # PII
    pii_scrubbing=True,
    pii_custom_patterns={
        "employee_id": r"\bEMP\d{6}\b",
    },

    # OpenTelemetry
    otel_enabled=True,
    otel_endpoint="http://localhost:4317",
)
```

## Alternative Entry Point: `darpan.init()`

For zero-config auto-patching, use the module-level `init()`:

```python
import darpan

mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    pii_scrubbing=True,
    otel_enabled=True,
    auto_patch=True,                 # Instrument sklearn, PyTorch, etc.
    patch_blacklist=["tensorflow"],  # Skip specific libraries
)
```

## Environment-Specific Settings

### Development

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="dev-model",
    pii_scrubbing=False,          # Disable for local dev
    fallback_dir="./.darpan-dev"  # Local, easy to clear
)
```

### Production

```python
mirror = DarpanMirror(
    api_url="https://api.darpan-mirror.io",
    api_key="prod-key",
    model_id="production-model",
    fallback_dir="/var/lib/darpan",  # Persistent storage
    pii_scrubbing=True,              # Always scrub in prod
)
```

### Testing

```python
import pytest

@pytest.fixture
def mock_mirror():
    return DarpanMirror(
        api_url="http://testserver",
        model_id="test",
        async_mode=False,  # Synchronous for tests
        pii_scrubbing=False,
    )
```

## Multiple Models

```python
from darpan_sdk import DarpanMirror

# Different mirrors for different models
churn_model = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="churn-prediction"
)

fraud_model = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="fraud-detection"
)
```

## PII Scrubbing Reference

PII scrubbing is powered by `PIIScrubber` in `darpan_sdk.pii`:

```python
from darpan_sdk.pii import PIIScrubber

scrubber = PIIScrubber(
    custom_patterns={"my_id": r"\bID-\d{5}\b"},
    replacement="[REDACTED]",
    enabled=True,
)

# Use directly for custom scrubbing
clean_text = scrubber.scrub_text("email: john@example.com")
clean_dict = scrubber.scrub_dict({"email": "john@example.com", "age": 30})
```

## OpenTelemetry

Enable OpenTelemetry for distributed tracing:

```python
from darpan_sdk.telemetry import configure_telemetry

configure_telemetry(
    service_name="my-model",
    otel_endpoint="http://localhost:4317",
)

# Or via DarpanMirror constructor
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="my-model",
    otel_enabled=True,
    otel_endpoint="http://localhost:4317",
)
```

## Configuration Precedence

1. **DarpanMirror constructor kwargs** (highest priority)
2. **Environment variables**
3. **Default values** (lowest priority)

Example:
```python
# Direct kwargs override everything
mirror = DarpanMirror(
    api_url="http://custom",  # This wins
    model_id="test"
)
# Even if DARPAN_API_URL env var is set
```
