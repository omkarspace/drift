# Darpan API Reference

Base URL: `http://localhost:8000` (development) or `https://api.yourdomain.com` (production)

Swagger docs: `/docs` | ReDoc: `/redoc`

---

## Authentication

Two methods: **JWT Bearer tokens** and **API keys**.

### JWT Bearer Token
```http
Authorization: Bearer <access_token>
```

### API Key
```http
X-API-Key: mlapi_<key>
```

Both are optional unless `REQUIRE_AUTH=true`.

> [!TIP]
> **Interactive Management**: While the underlying API supports these features, we recommend using the **Settings Hub** (`/settings`) in the Darpan UI for managing **API Keys** and **Webhook** alerting pipelines. This provides real-time validation and a simplified management interface.

---

## Endpoints Overview

| # | Method | Path | Auth | Description |
|---|--------|------|------|-------------|
| 1 | `GET` | `/` | No | Service info |
| 2 | `GET` | `/health` | Optional | Health check |
| 3 | `GET` | `/health/ready` | Optional | Readiness probe |
| 4 | `POST` | `/auth/login` | No | Login with credentials |
| 5 | `POST` | `/auth/refresh` | No | Refresh access token |
| 6 | `GET` | `/auth/me` | JWT | Current user info |
| 7 | `GET` | `/auth/supabase/me` | Supabase JWT | Supabase user info |
| 8 | `POST` | `/predict` | Optional | Make prediction |
| 9 | `POST` | `/feedback` | Optional | Submit ground truth |
| 10 | `GET` | `/metrics` | No | Prometheus metrics |
| 11 | `GET` | `/metrics/slices` | Optional | Slice fairness metrics |
| 12 | `GET` | `/metrics/custom` | Optional | List custom metrics |
| 13 | `POST` | `/metrics/custom` | Optional | Create custom metric |
| 14 | `DELETE` | `/metrics/custom/{name}` | Optional | Delete custom metric |
| 15 | `GET` | `/metrics/custom/evaluate` | Optional | Evaluate custom metrics |
| 16 | `GET` | `/metrics/prediction-distribution` | Optional | Distribution comparison |
| 17 | `GET` | `/metrics/feature-attribution` | Optional | Feature drift scores |
| 18 | `GET` | `/metrics/unstable-features` | Optional | Unstable features |
| 19 | `POST` | `/model/register` | Optional | Register model |
| 20 | `GET` | `/model/list` | Optional | List models |
| 21 | `GET` | `/model/{model_id}` | Optional | Get model details |
| 22 | `DELETE` | `/model/{model_id}` | Optional | Delete model |
| 23 | `GET` | `/alerts` | Optional | List alerts |
| 24 | `POST` | `/alerts` | Optional | Create alert |
| 25 | `PUT` | `/alerts/{alert_id}/acknowledge` | Optional | Acknowledge alert |
| 26 | `PUT` | `/alerts/{alert_id}/resolve` | Optional | Resolve alert |
| 27 | `GET` | `/alerts/rules` | Optional | List alert rules |
| 28 | `POST` | `/alerts/rules` | Optional | Create alert rule |
| 29 | `DELETE` | `/alerts/rules/{rule_id}` | Optional | Delete alert rule |
| 30 | `GET` | `/ab/experiments` | Optional | List A/B experiments |
| 31 | `POST` | `/ab/experiments` | Optional | Create experiment |
| 32 | `POST` | `/ab/experiments/{exp_id}/record` | Optional | Record prediction |
| 33 | `GET` | `/ab/experiments/{exp_id}/results` | Optional | Get results |
| 34 | `PUT` | `/ab/experiments/{exp_id}/status` | Optional | Update status |
| 35 | `POST` | `/predict/log` | Optional | Log prediction (SDK) |
| 36 | `POST` | `/predict/log/batch` | Optional | Log batch predictions (SDK) |
| 37 | `GET` | `/predictions/list` | Optional | List predictions (SDK) |
| 38 | `GET` | `/health` | Optional | Health check |
| 39 | `GET` | `/health/models` | Optional | All models health (simple) |
| 40 | `GET` | `/model/{model_id}/health-score` | Optional | Health score (0-100) |
| 41 | `GET` | `/model/{model_id}/health-simple` | Optional | Simple health (plain English) |
| 42 | `GET` | `/model/{model_id}/recommendations` | Optional | AI recommendations |
| 43 | `POST` | `/llm/log` | Optional | Log LLM request |
| 44 | `GET` | `/llm/{model_id}/metrics` | Optional | LLM metrics (cost, latency) |
| 45 | `GET` | `/llm/models` | Optional | List LLM models |
| 46 | `GET` | `/onboarding/status` | Optional | Onboarding progress |
| 47 | `GET` | `/metrics/plain` | Optional | Metrics with plain English labels |
| 48 | `POST` | `/api/v1/reflection/detect` | Optional | Trigger reflection/distortion detection |
| 49 | `GET` | `/api/v1/reflection/status/{task_id}` | Optional | Reflection task status |
| 50 | `GET` | `/api/v1/reflection/latest/{model_name}` | Optional | Latest reflection result |
| 51 | `POST` | `/api/v1/reflection/batch` | Optional | Batch reflection/distortion detection |
| 52 | `GET` | `/api/v1/reflection/history/{model_name}` | Optional | Reflection history |

---

## Detailed Endpoints

### Health

#### `GET /`
Returns service information.

**Response:**
```json
{
  "service": "ML Model API",
  "version": "1.0.0",
  "status": "running",
  "docs": "/docs"
}
```

#### `GET /health`
Health check with dependency status.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "model_version": "1.0.0",
  "model_loaded": true,
  "timestamp": "2024-01-15T10:30:00",
  "database_connected": true,
  "cache_connected": true
}
```

#### `GET /health/ready`
Kubernetes readiness probe. Returns 200 if model loaded and data dir writable.

---

### Authentication

#### `POST /auth/login`
Authenticate with username and password.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 1800
}
```

#### `POST /auth/refresh`
Refresh access token using refresh token.

**Request:** `refresh_token=<token>` (query parameter)

**Response:** Same as login response.

#### `GET /auth/me`
Get current user info. Requires JWT Bearer token.

**Response:**
```json
{
  "username": "admin",
  "email": "admin@example.com",
  "full_name": "Administrator",
  "scopes": ["admin", "predict", "metrics", "feedback"],
  "disabled": false
}
```

#### `GET /auth/supabase/me`
Get Supabase user info with roles and permissions. Requires Supabase JWT Bearer token.

**Response:**
```json
{
  "user_id": "uuid",
  "email": "user@example.com",
  "username": "user",
  "is_admin": false,
  "role": "analyst",
  "user_metadata": {},
  "app_metadata": {}
}
```

---

### Prediction

#### `POST /predict`
Make an Iris classification prediction. Rate-limited.

**Request:**
```json
{
  "sepal_length": 5.1,
  "sepal_width": 3.5,
  "petal_length": 1.4,
  "petal_width": 0.2
}
```

**Validation:** Values must be `float >= 0`. Warnings for values outside typical Iris range (sepal: 4.0-8.0, width: 1.5-5.0).

**Response:**
```json
{
  "prediction_id": "550e8400-e29b-41d4",
  "prediction": 0,
  "confidence": 0.95,
  "request_id": "req-uuid",
  "timestamp": "2024-01-15T10:30:00",
  "processing_time_ms": 12.5
}
```

**Error responses:**
- `422` — Invalid input values (NaN, Inf, out of range)
- `429` — Rate limit exceeded
- `503` — Model not loaded

#### `POST /feedback`
Submit ground truth for a prediction.

**Request:**
```json
{
  "prediction_id": "550e8400-e29b-41d4",
  "actual": 0
}
```

**Response:**
```json
{
  "status": "updated",
  "prediction_id": "550e8400-e29b-41d4",
  "actual": 0,
  "source": "database"
}
```

---

### Metrics

#### `GET /metrics`
Prometheus metrics endpoint. Returns text format for Prometheus scraping.

#### `GET /metrics/slices?model_version=1.0.0&slice_name=region`
Get per-slice fairness metrics.

**Response:**
```json
[
  {
    "slice_name": "region",
    "slice_value": "US",
    "model_version": "1.0.0",
    "sample_size": 1250,
    "accuracy": 0.92,
    "precision": 0.90,
    "recall": 0.91,
    "f1": 0.905,
    "tpr": 0.91,
    "fpr": 0.05,
    "drift_score": 0.08,
    "calculated_at": "2024-01-15T10:30:00"
  }
]
```

#### `GET /metrics/prediction-distribution`
Get prediction class distribution comparison.

**Response:**
```json
{
  "reference_distribution": {"0": 50, "1": 100, "2": 50},
  "current_distribution": {"0": 45, "1": 85, "2": 70},
  "reference_probabilities": {"0": 0.25, "1": 0.50, "2": 0.25},
  "current_probabilities": {"0": 0.225, "1": 0.425, "2": 0.35},
  "classes": ["0", "1", "2"],
  "kl_divergence": 0.085,
  "entropy": 1.02,
  "class_imbalance_ratio": 1.89,
  "total_current": 200,
  "total_reference": 200,
  "imbalance_warning": false
}
```

#### `GET /metrics/feature-attribution`
Get per-feature drift scores with stability analysis.

**Response:**
```json
{
  "feature_drift": {"petal_width": 0.52, "petal_length": 0.45, "sepal_length": 0.12, "sepal_width": 0.08},
  "stability": {"petal_width": {"variance": 0.01, "unstable": false, "runs_tracked": 5}},
  "unstable_features": [],
  "most_drifted": "petal_width",
  "avg_drift": 0.29,
  "drift_threshold": 0.3,
  "features_above_threshold": ["petal_width", "petal_length"]
}
```

#### `GET /metrics/unstable-features`
List features with high drift variance across monitoring runs.

#### `GET /metrics/custom`
List all custom metric definitions with evaluated values.

#### `POST /metrics/custom`
Create a custom metric definition.

**Request:**
```json
{
  "name": "custom_drift_mean",
  "query": "avg(model_feature_drift)",
  "threshold": 0.25,
  "direction": "above",
  "description": "Average feature drift"
}
```

**Supported query functions:** `avg`, `mean`, `max`, `min`, `sum`, `count`, arithmetic expressions.

#### `DELETE /metrics/custom/{name}`
Delete a custom metric by name.

#### `GET /metrics/custom/evaluate`
Evaluate all custom metrics against their thresholds.

---

### Model Management

#### `POST /model/register`
Register a new model.

**Request:**
```json
{
  "name": "Iris Classifier v2",
  "version": "2.0.0",
  "model_type": "classification",
  "framework": "sklearn",
  "description": "Improved Iris model",
  "features": [{"name": "sepal_length", "description": "Sepal length in cm"}],
  "classes": ["setosa", "versicolor", "virginica"],
  "metrics": {"accuracy": 0.96},
  "hf_repo_id": "username/model-name",
  "hf_token": "hf_xxx"
}
```

**Response:**
```json
{
  "model_id": "iris-classifier-v2-2.0.0",
  "name": "Iris Classifier v2",
  "version": "2.0.0",
  "status": "registered",
  "message": "Model Iris Classifier v2 v2.0.0 registered successfully"
}
```

#### `GET /model/list`
List all registered models with metadata and prediction counts.

#### `GET /model/{model_id}`
Get detailed model information.

#### `DELETE /model/{model_id}`
Delete a model from the registry.

---

### Alerts

#### `GET /alerts?status_filter=firing&severity=critical&limit=50&offset=0`
List alerts with optional filtering.

**Response:**
```json
[
  {
    "id": 1,
    "alert_name": "HighDataDistortion",
    "severity": "warning",
    "message": "Data distortion score 0.42 exceeds mirror limit 0.3",
    "metric_name": "model_data_distortion",
    "metric_value": 0.42,
    "threshold": 0.3,
    "status": "firing",
    "fired_at": "2024-01-15T10:30:00",
    "acknowledged_at": null,
    "resolved_at": null,
    "notified_channels": "slack"
  }
]
```

#### `POST /alerts`
Create a new alert.

**Request:**
```json
{
  "alert_name": "HighDataDrift",
  "severity": "warning",
  "message": "Data drift detected",
  "metric_name": "model_data_drift",
  "metric_value": 0.42,
  "threshold": 0.3,
  "notified_channels": "slack"
}
```

#### `PUT /alerts/{alert_id}/acknowledge`
Mark a firing alert as acknowledged.

#### `PUT /alerts/{alert_id}/resolve`
Mark an alert as resolved.

#### `GET /alerts/rules`
List all alert rules.

#### `POST /alerts/rules`
Create an alert rule.

**Request:**
```json
{
  "name": "High Data Drift",
  "description": "Alert when drift exceeds 0.3",
  "metric_name": "model_data_drift",
  "condition": ">",
  "threshold": 0.3,
  "severity": "warning",
  "channels": "slack,email"
}
```

#### `DELETE /alerts/rules/{rule_id}`
Delete an alert rule.

---

### A/B Testing

#### `GET /ab/experiments`
List all A/B experiments with stats.

**Response:**
```json
[
  {
    "id": 1,
    "name": "Iris v1 vs v2",
    "model_a": "iris-classifier-v1",
    "model_b": "iris-classifier-v2",
    "traffic_split": 0.5,
    "status": "active",
    "created_at": "2024-01-15T10:30:00",
    "total_predictions_a": 500,
    "total_predictions_b": 480,
    "accuracy_a": 0.92,
    "accuracy_b": 0.94,
    "p_value": 0.03,
    "winner": "iris-classifier-v2",
    "confidence": 0.97
  }
]
```

#### `POST /ab/experiments`
Create an A/B experiment.

**Request:**
```json
{
  "name": "Iris v1 vs v2",
  "model_a": "iris-classifier-v1",
  "model_b": "iris-classifier-v2",
  "traffic_split": 0.5
}
```

#### `POST /ab/experiments/{exp_id}/record`
Record a prediction for an experiment.

**Request:**
```json
{
  "model_version": "iris-classifier-v1",
  "prediction": 1,
  "actual": 0
}
```

#### `GET /ab/experiments/{exp_id}/results`
Get experiment results with accuracy comparison and winner.

#### `PUT /ab/experiments/{exp_id}/status?status=completed`
Update experiment status. Values: `active`, `completed`, `paused`.

---

### Drift Detection

#### `POST /api/v1/drift/detect`
Trigger async drift detection (Celery) or synchronous fallback.

**Request:**
```json
{
  "model_name": "iris-classifier",
  "production_data_path": "/data/predictions.csv",
  "reference_data_path": "/data/reference.csv",
  "config": {"threshold": 0.3}
}
```

**Response:**
```json
{
  "task_id": "celery-task-uuid",
  "status": "pending",
  "model_name": "iris-classifier",
  "message": "Drift detection initiated"
}
```

#### `GET /api/v1/drift/status/{task_id}`
Poll drift detection task status.

**Response:**
```json
{
  "task_id": "celery-task-uuid",
  "status": "completed",
  "model_name": "iris-classifier",
  "timestamp": "2024-01-15T10:35:00",
  "drift_detected": true,
  "drift_score": 0.42,
  "feature_results": [{"feature": "petal_length", "drift_score": 0.45}],
  "recommendations": ["Model retraining recommended"],
  "processing_time_seconds": 2.5
}
```

#### `GET /api/v1/drift/latest/{model_name}`
Get latest drift result for a model.

#### `POST /api/v1/drift/batch`
Trigger batch drift detection for multiple models.

**Request:**
```json
{
  "models": [
    {"model_name": "model-a", "production_data_path": "/data/a.csv", "reference_data_path": "/data/ref_a.csv"}
  ],
  "schedule": "once"
}
```

#### `GET /api/v1/drift/history/{model_name}?limit=50`
Get drift detection history for a model.

---

### SDK Ingestion (Python SDK)

#### `POST /predict/log`
Log a prediction from the Python SDK.

**Request:**
```json
{
  "model_id": "my-churn-model",
  "features": {"age": 34, "balance": 1200, "tenure": 12},
  "prediction": 1,
  "prediction_proba": [0.15, 0.85],
  "timestamp": "2024-01-15T10:30:00"
}
```

**Response:**
```json
{
  "status": "logged",
  "prediction_id": "uuid",
  "cached": false
}
```

#### `POST /predict/log/batch`
Log multiple predictions in batch.

**Request:**
```json
{
  "predictions": [
    {"model_id": "my-model", "features": {"x": 1}, "prediction": 0},
    {"model_id": "my-model", "features": {"x": 2}, "prediction": 1}
  ]
}
```

#### `GET /predictions/list`
List logged predictions with optional filtering.

---

### Health View (Non-Technical)

#### `GET /health`
Overall platform health status.

**Response:**
```json
{
  "status": "healthy",
  "overall_health": "good",
  "models_count": 3,
  "active_alerts": 0,
  "uptime_today": 99.2,
  "last_updated": "2024-01-15T10:30:00"
}
```

#### `GET /health/models`
All models health in simple format.

**Response:**
```json
[
  {
    "model_id": "iris-classifier",
    "model_name": "Iris Classifier",
    "health_score": 94,
    "status": "healthy",
    "status_message": "Model is performing normally. No action needed.",
    "accuracy": 96,
    "drift_level": "low",
    "predictions_today": 1247
  }
]
```

---

### Model Health & Recommendations

#### `GET /model/{model_id}/health-score`
Get health score (0-100) with breakdown.

**Response:**
```json
{
  "model_id": "iris-classifier",
  "health_score": 87,
  "breakdown": {
    "drift_score": 15,
    "accuracy_score": 10,
    "alert_score": 0
  },
  "alerts_count": 1,
  "last_prediction": "2024-01-15T10:30:00"
}
```

#### `GET /model/{model_id}/health-simple`
Get simplified health with plain English messages.

**Response:**
```json
{
  "model_id": "iris-classifier",
  "health_score": 87,
  "status": "healthy",
  "status_message": "Model is performing normally. No action needed.",
  "accuracy": 96,
  "drift": "low",
  "predictions_today": 1247,
  "metric_labels": {
    "kl_divergence": "Prediction distribution shift",
    "ks_test_p_value": "Data similarity score"
  }
}
```

#### `GET /model/{model_id}/recommendations`
Get prioritized action items.

**Response:**
```json
[
  {
    "priority": "medium",
    "category": "monitor",
    "title": "Slight drift detected in petal_width",
    "description": "Feature petal_width has drifted 0.15 above baseline.",
    "evidence": {"feature": "petal_width", "drift_score": 0.45},
    "action_items": ["Monitor petal_width for 24h", "Check data pipeline for changes"]
  }
]
```

---

### Onboarding

#### `GET /onboarding/status`
Get onboarding progress.

**Response:**
```json
{
  "model_registered": true,
  "reference_data_uploaded": true,
  "first_prediction_received": true,
  "first_monitoring_run_complete": true,
  "onboarding_complete": true
}
```

---

### LLM Monitoring

#### `POST /llm/log`
Log an LLM request.

**Request:**
```json
{
  "model_id": "gpt4-cs",
  "provider": "openai",
  "prompt": "How do I reset my password?",
  "response": "To reset your password, click...",
  "prompt_tokens": 15,
  "completion_tokens": 45,
  "latency_ms": 450,
  "cost_usd": 0.002,
  "user_id": "user-123"
}
```

#### `GET /llm/{model_id}/metrics?window=24h`
Get LLM metrics for a model.

**Response:**
```json
{
  "model_id": "gpt4-cs",
  "window": "24h",
  "total_requests": 1523,
  "total_cost_usd": 4.52,
  "total_tokens": 45678,
  "avg_latency_ms": 450,
  "p50_latency_ms": 380,
  "p95_latency_ms": 890,
  "p99_latency_ms": 1200,
  "error_rate": 0.02,
  "cost_projection_monthly": 135.60
}
```

#### `GET /llm/models`
List all monitored LLM models.

---

### Metrics (Plain English)

#### `GET /metrics/plain`
Get metrics with plain English labels instead of technical terms.

**Response:**
```json
{
  "model_data_drift": {"value": 0.25, "label": "Input data drift: Low"},
  "model_prediction_drift": {"value": 0.08, "label": "Prediction distribution shift: Minimal"},
  "model_accuracy": {"value": 0.96, "label": "Balanced accuracy: Excellent"},
  "model_f1": {"value": 0.94, "label": "Balanced accuracy: Excellent"}
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "error": "error_code",
  "detail": "Human-readable message",
  "request_id": "uuid",
  "timestamp": "2024-01-15T10:30:00",
  "path": "/api/path"
}
```

| Status | Error | Description |
|--------|-------|-------------|
| 401 | `Invalid API key` | API key is invalid |
| 401 | `API key is required` | No API key provided |
| 404 | `Not found` | Resource does not exist |
| 409 | `Conflict` | Resource already exists |
| 422 | `Validation error` | Request body validation failed |
| 429 | `Rate limit exceeded` | Too many requests |
| 503 | `Model not loaded` | ML model not available |
| 503 | `Database not available` | PostgreSQL connection failed |

---

## Prometheus Metrics

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `model_requests_total` | Counter | endpoint, status | Total prediction requests |
| `model_request_latency_seconds` | Histogram | endpoint | Request latency |
| `model_prediction_class_count` | Counter | class | Predictions per class |
| `model_accuracy` | Gauge | - | Rolling accuracy from feedback |
| `model_data_drift` | Gauge | - | Data drift score |
| `model_prediction_drift` | Gauge | - | Prediction drift score |
| `model_precision` | Gauge | - | Model precision |
| `model_recall` | Gauge | - | Model recall |
| `model_f1` | Gauge | - | Model F1 score |
| `model_missing_values_ratio` | Gauge | - | Missing values ratio |
| `model_feature_drift` | Gauge | feature | Per-feature drift score |
