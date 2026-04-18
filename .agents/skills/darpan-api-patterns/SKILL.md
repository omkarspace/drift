---
name: darpan-api-patterns
description: Guidelines and patterns for developing the Darpan Backend (FastAPI). Includes schemas for reflection results, Mirror Limit logic, and premium response structures. Use when adding new endpoints, modifying schemas, or implementing backend logic.
---

# Darpan API Patterns

This skill ensures that all Darpan backend components are consistent, performant, and follow our "Reflexive Observer" architecture.

## Endpoint Structure

Always use the `APIRouter` for modularity. Group related endpoints into dedicated routers.

```python
from fastapi import APIRouter, Depends
from schemas import ReflectionResponse

router = APIRouter(prefix="/api/v1/reflection", tags=["reflection"])

@router.get("/status", response_model=ReflectionResponse)
async def get_reflection_status():
    """Observe the current state of model reflection."""
    pass
```

## Schema Naming & Patterns

Use Pydantic V2. All schemas must use camelCase for the JSON output but snake_case for Python implementation.

```python
from pydantic import BaseModel, Field, ConfigDict

class DarpanBaseModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

class MirrorLimit(DarpanBaseModel):
    metric_name: str
    threshold: float = Field(..., description="The distortion level that triggers an alert.")
    is_breached: bool = False
```

## Mirror Limit Logic (Thresholds)

Thresholds are referred to as **Mirror Limits**. Logic should prioritize "safe-by-default" configurations.

- **Sensitivity**: High sensitivity (low limits) for critical features.
- **Grace Periods**: Implement a 3-run grace period for transient distortions before firing alerts.
- **AI Recommendations**: Each breached limit should trigger an automatic recommendation for the user.

## Observability

Every endpoint must be instrumented with OpenTelemetry.

```python
from opentelemetry import trace

tracer = trace.get_tracer(__name__)

@router.post("/predict")
async def predict(data: dict):
    with tracer.start_as_current_span("darpan_inference"):
        # Inference logic here
        pass
```

## Quality Control
- **Sync vs Async**: Prefer `async def` for I/O bound tasks (DB queries, Cache) and regular `def` for CPU bound tasks (Drift computation).
- **Error Handling**: Use custom exception handlers to return branded JSON error responses with unique trace IDs.
