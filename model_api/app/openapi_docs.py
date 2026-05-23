"""
OpenAPI Documentation for Darpan API.

This module provides the OpenAPI schema and documentation.
"""

from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi

app = FastAPI(
    title="Darpan ML Observability API",
    description="""
# Darpan API

ML observability platform for detecting model drift, monitoring quality metrics, and automating remediation.

## Features

- **Drift Detection**: Detect data drift, concept drift, and model degradation
- **Quality Monitoring**: Track accuracy, precision, recall, and custom metrics
- **LLM-as-Judge**: Use LLMs to evaluate prediction quality
- **RAG Metrics**: Monitor retrieval-augmented generation pipelines
- **What-If Sandbox**: Predict drift before deploying new models
- **API Keys**: Programmatic access with scoped permissions
- **Webhooks**: Real-time notifications for alerts
- **Audit Log**: SOC2-compliant audit trail

## Authentication

Pass your API key in the `Authorization` header:

```
Authorization: Bearer dk_your_api_key
```

## Rate Limits

- 60 requests/minute
- 10,000 requests/day

## SDK

Use the Python SDK for easiest integration:

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")
mirror.log_reflection(
    features={"age": 35, "tenure": 24},
    prediction={"class": "churn"},
    actual={"class": "churn"}
)
```
    """,
    version="1.0.0",
    contact={
        "name": "Darpan Team",
        "url": "https://darpan.ai",
        "email": "support@darpan.ai"
    },
    license={
        "name": "MIT",
        "url": "https://github.com/darpan-ai/darpan/blob/main/LICENSE"
    },
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_tags=[
        {"name": "Models", "description": "Model management operations"},
        {"name": "Reflections", "description": "Prediction logging and retrieval"},
        {"name": "Drift", "description": "Drift detection and analysis"},
        {"name": "Alerts", "description": "Alert management"},
        {"name": "Health", "description": "System and model health"},
        {"name": "Audit", "description": "Audit log operations"},
        {"name": "API Keys", "description": "API key management"},
        {"name": "Webhooks", "description": "Webhook configuration"},
        {"name": "Notifications", "description": "Notification management"},
        {"name": "Metrics", "description": "Prometheus metrics"},
    ]
)


def custom_openapi():
    """Generate custom OpenAPI schema."""
    if app.openapi_schema:
        return app.openapi_schema
    
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    
    # Add security scheme
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "description": "API key authentication"
        },
        "ApiKeyHeader": {
            "type": "apiKey",
            "in": "header",
            "name": "X-API-Key"
        }
    }
    
    # Add default security
    openapi_schema["security"] = [
        {"BearerAuth": []},
        {"ApiKeyHeader": []}
    ]
    
    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi


# API versions
API_V1 = "/api/v1"
API_V2 = "/api/v2"

# Common parameters
PAGINATION_PARAMS = {
    "limit": {"query": {"ge": 1, "le": 100}, "default": 50},
    "offset": {"query": {"ge": 0}, "default": 0}
}

# Error responses
ERROR_RESPONSES = {
    400: {"description": "Bad Request - Invalid input"},
    401: {"description": "Unauthorized - Invalid API key"},
    403: {"description": "Forbidden - Insufficient permissions"},
    404: {"description": "Not Found - Resource doesn't exist"},
    422: {"description": "Validation Error - Invalid parameters"},
    429: {"description": "Rate Limit Exceeded"},
    500: {"description": "Internal Server Error"}
}