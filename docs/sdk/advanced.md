# SDK Advanced Usage

Advanced patterns for the darpan-sdk including async operations, batching, and custom configurations.

## Async Mode

The SDK supports non-blocking operations via a background worker thread:

### Enable Async Mode

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="async-model",
    async_mode=True  # Default - uses background thread
)

# Non-blocking call - returns immediately
mirror.log_reflection(
    features={"feature1": 0.5, "feature2": 1.2},
    prediction=1
)
```

Reflections are queued and sent by a daemon worker thread. The thread handles both single sends and batch flushing.

## Batching

For high-throughput scenarios, batch reflections locally:

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="batch-model",
    batch_size=100,      # Send every 100 reflections
    flush_interval=5.0   # Or every 5 seconds
)

# Reflections queued locally, sent in batches
for i in range(1000):
    mirror.log_reflection(
        features={"x": i},
        prediction=i % 2
    )
```

### Manual Flush

Reflections are flushed automatically by the batch timer. To close down cleanly:

```python
# Stop worker and flush remaining reflections
mirror.close()
```

## Custom Configuration

### Per-Request Overrides

```python
mirror.log_reflection(
    features={"feature": 1.0},
    prediction=1,
    confidence=0.95,
    metadata={"custom": "value"}  # Custom metadata
)
```

## Error Handling

The SDK handles failures gracefully by falling back to local CSV storage:

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="error-handling-model"
)

try:
    mirror.log_reflection(
        features={"x": 1},
        prediction=1
    )
except Exception as e:
    # Falls back to local CSV storage automatically
    print(f"Error: {e}, using offline mode")
```

## Offline Mode

The SDK automatically handles connectivity issues:

```python
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="offline-model",
    fallback_dir="/path/to/offline/storage"
)

# If API unreachable, reflections are saved to fallback_dir as CSV
# Automatically retries on next request when connection restored
```

### Check Pending Reflections

```python
# Check pending reflections in batch buffer
# (The batch is flushed automatically by the background worker)
print(f"Pending: {mirror._batch.size()}")  # For debugging
```

## Logging Configuration

```python
import logging

logging.basicConfig(level=logging.DEBUG)

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="debug-model"
)
```

## Integration with FastAPI

### Dependency Injection

```python
from fastapi import Depends
from darpan_sdk import DarpanMirror

def get_mirror():
    return DarpanMirror(
        api_url="http://localhost:8000",
        model_id="api-model"
    )

@app.post("/predict")
async def predict(
    features: dict,
    mirror: DarpanMirror = Depends(get_mirror)
):
    result = model.predict(features)
    mirror.log_reflection(features=features, prediction=result)
    return {"prediction": result}
```

### Middleware

```python
from fastapi import FastAPI, Request
from darpan_sdk import DarpanMirror

app = FastAPI()
mirror = DarpanMirror(api_url="http://localhost:8000", model_id="middleware")

@app.middleware("http")
async def monitor_requests(request: Request, call_next):
    response = await call_next(request)
    mirror.log_reflection(
        features={"path": request.url.path, "method": request.method},
        prediction=response.status_code
    )
    return response
```

## Context Manager

```python
with DarpanMirror(
    api_url="http://localhost:8000",
    model_id="temp-model"
) as mirror:
    mirror.log_reflection(features={"x": 1}, prediction=1)
# Automatically flushed and cleaned up
```

## Testing

```python
import pytest
from darpan_sdk import DarpanMirror

@pytest.fixture
def mirror():
    return DarpanMirror(
        api_url="http://testserver",
        model_id="test-model"
    )

def test_log_reflection(mirror):
    reflection_id = mirror.log_reflection(
        features={"x": 1},
        prediction=1
    )
    assert reflection_id is not None
```
