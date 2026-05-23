# API Endpoints Reference

Complete reference for Darpan API endpoints.

## Base URL

```
Development: http://localhost:8000
Production:  https://api.darpan-mirror.io
```

## Authentication

Include auth header in requests:

```
Authorization: Bearer <token>
X-User-Role: <role>
```

## Endpoints

### Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/health/detailed` | Detailed health |

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0"
}
```

---

### Models

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/models` | List models |
| POST | `/api/v1/models` | Create model |
| GET | `/api/v1/models/{id}` | Get model |
| DELETE | `/api/v1/models/{id}` | Delete model |

---

### Reflection (Drift Detection)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/reflection/check` | Check drift |
| GET | `/api/v1/reflection/history` | Get drift history |
| GET | `/api/v1/reflection/status` | Current status |

**Request:**
```json
{
  "reference_data": [...],
  "current_data": [...]
}
```

**Response:**
```json
{
  "distortion_score": 0.15,
  "mirror_limits_breached": [],
  "features": [
    {"name": "age", "ks_score": 0.12},
    {"name": "income", "ks_score": 0.08}
  ]
}
```

---

### Alerts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/alerts` | List alerts |
| POST | `/api/v1/alerts` | Create alert |
| PUT | `/api/v1/alerts/{id}` | Update alert |
| DELETE | `/api/v1/alerts/{id}` | Delete alert |

---

### Workspaces

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/workspaces` | List workspaces |
| POST | `/api/v1/workspaces` | Create workspace |
| GET | `/api/v1/workspaces/{id}` | Get workspace |
| PUT | `/api/v1/workspaces/{id}` | Update workspace |

---

### LLM Transmissions

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/llm/transmission` | Log transmission |
| GET | `/api/v1/llm/metrics` | Get LLM metrics |
| GET | `/api/v1/llm/costs` | Get cost summary |

---

### Remediation

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/remediation/trigger` | Trigger retraining |
| GET | `/api/v1/remediation/status` | Get status |

---

## Response Formats

### Success

```json
{
  "data": {...},
  "meta": {
    "version": "1.0.0",
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Error

```json
{
  "error": "error_code",
  "message": "Human readable message",
  "request_id": "uuid"
}
```

### Pagination

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 100
  }
}
```

## Rate Limits

- Default: 100 requests/minute
- Configurable per workspace

---

## SDK Integration

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="my-model"
)

# Makes API call internally
mirror.log_reflection(
    features={"x": 1},
    prediction=1
)
```