# Darpan CLI Reference

## Quick Start

```bash
# Install SDK
pip install darpan-sdk

# Initialize with zero config
import darpan
darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model"
)
```

## SDK Usage

```python
import darpan
from darpan_sdk import DarpanMirror

# Initialize with auto-patching (returns DarpanMirror)
mirror = darpan.init(api_url="http://localhost:8000", model_id="my-model")

# Log a reflection
mirror.log_reflection(
    features={"age": 35, "tenure": 24},
    prediction={"class": "churn"},
    actual={"class": "churn"}
)
```

See the [SDK Quick Start](sdk/quick-start.md) for full API reference.

## API Endpoints

Use curl or the SDK to interact with Darpan:

```bash
# Check API health
curl http://localhost:8000/health

# Query drift for a model
curl http://localhost:8000/api/v1/models/my-model/drift

# Get model health
curl http://localhost:8000/api/v1/models/my-model/health

# Create API key (via frontend at http://localhost:3000/settings)

# List models
curl http://localhost:8000/api/v1/models
```

## Configuration

Create `~/.darpan/config.yaml`:

```yaml
api_url: http://localhost:8000
api_key: dk_xxx...
model_id: default-model
pii_scrubbing: true
otel_enabled: true
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DARPAN_API_URL` | API endpoint |
| `DARPAN_API_KEY` | API key |
| `DARPAN_MODEL_ID` | Default model |
| `DARPAN_PII_SCRUB` | Enable PII scrubbing |
| `DARPAN_OTEL` | Enable OpenTelemetry |

## Common Issues

**Connection refused**: Check API is running at `http://localhost:8000`

**401 Unauthorized**: Run `darpan apikey create` and update config

**Module not found**: Run `pip install darpan-sdk --upgrade`

**Import errors**: SDK has fallback for missing optional deps (sklearn, opentelemetry)