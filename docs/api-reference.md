# API Endpoint Reference

## Base URL

```
http://localhost:8000/api/v1
```

## Authentication

All endpoints require authentication via API key:

```
Authorization: Bearer dk_your_api_key
```

Or via X-API-Key header:

```
X-API-Key: dk_your_api_key
```

---

## Models

Base path: `/api/v1/model`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/model/list` | List models |
| POST | `/api/v1/model/register` | Register model |
| GET | `/api/v1/model/{model_id}` | Get model |
| GET | `/api/v1/model/{model_id}/health-score` | Model health score |
| GET | `/api/v1/model/{model_id}/recommendations` | Recommendations |
| GET | `/api/v1/model/{model_id}/reference` | Reference data |

---

## Reflections (Drift Detection)

Base path: `/api/v1`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/reflect` | Log a prediction reflection |
| POST | `/api/v1/feedback` | Submit feedback |
| POST | `/api/v1/feedback/bulk` | Bulk feedback |
| GET | `/api/v1/reflections/unlabeled` | Unlabeled reflections |

---

## Alerts

Base path: `/api/v1/alerts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/alerts` | List alerts |
| POST | `/api/v1/alerts` | Create alert |
| GET | `/api/v1/alerts/rules` | Alert rules |
| POST | `/api/v1/alerts/rules` | Create rule |
| GET | `/api/v1/alerts/rules/{rule_id}` | Get rule |
| PUT | `/api/v1/alerts/rules/{rule_id}` | Update rule |
| DELETE | `/api/v1/alerts/rules/{rule_id}` | Delete rule |
| POST | `/api/v1/alerts/{alert_id}/acknowledge` | Acknowledge alert |
| POST | `/api/v1/alerts/{alert_id}/resolve` | Resolve alert |

---

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | System health check |
| GET | `/api/v1/health` | Health (v1) |
| GET | `/api/v1/health/live` | Liveness probe |
| GET | `/api/v1/health/ready` | Readiness probe |
| GET | `/api/v1/health/models` | All models health |
| GET | `/api/v1/health/models/{model_id}` | Model health |
| POST | `/api/v1/health/models/{model_id}/reset` | Reset health |

---

## API Keys

Base path: `/api/v1/api-keys`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/api-keys` | Create API key |
| GET | `/api/v1/api-keys` | List API keys |
| DELETE | `/api/v1/api-keys/{key_id}` | Revoke API key |
| POST | `/api/v1/api-keys/{key_id}/rotate` | Rotate API key |
| GET | `/api/v1/api-keys/scopes` | Available scopes |

---

## Webhooks

Base path: `/api/v1/webhooks`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/webhooks` | Create webhook |
| GET | `/api/v1/webhooks` | List webhooks |
| GET | `/api/v1/webhooks/{webhook_id}` | Get webhook |
| PUT | `/api/v1/webhooks/{webhook_id}` | Update webhook |
| DELETE | `/api/v1/webhooks/{webhook_id}` | Delete webhook |
| POST | `/api/v1/webhooks/{webhook_id}/test` | Test webhook |
| POST | `/api/v1/webhooks/{webhook_id}/toggle` | Toggle webhook |

---

## Notifications

Base path: `/api/v1/notifications`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/notifications` | List notifications |
| GET | `/api/v1/notifications/{notification_id}` | Get notification |
| POST | `/api/v1/notifications/{notification_id}/read` | Mark as read |
| POST | `/api/v1/notifications/read-all` | Mark all as read |
| GET | `/api/v1/notifications/unread-count` | Unread count |
| GET | `/api/v1/notifications/preferences` | Get preferences |
| PUT | `/api/v1/notifications/preferences` | Update preferences |

---

## Audit Log

Base path: `/api/v1/audit`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/audit` | Query audit log |
| GET | `/api/v1/audit/export` | Export audit log |
| GET | `/api/v1/audit/stats` | Audit statistics |

---

## Metrics

Base path: `/api/v1/metrics`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/metrics` | Prometheus metrics |
| GET | `/api/v1/metrics/json` | JSON metrics |
| POST | `/api/v1/metrics/reset` | Reset metrics |

---

## LLM Monitoring

Base path: `/api/v1/llm`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/llm/log` | Log LLM inference |
| GET | `/api/v1/llm/logs` | List LLM logs |
| GET | `/api/v1/llm/models` | List LLM models |
| POST | `/api/v1/llm/quality-judge` | LLM-as-Judge evaluation |
| GET | `/api/v1/llm/{model_id}/metrics` | LLM metrics |

---

## Workspaces

Base path: `/api/v1/workspaces`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/workspaces` | Create workspace |
| GET | `/api/v1/workspaces` | List workspaces |
| GET | `/api/v1/workspaces/{workspace_id}` | Get workspace |
| GET | `/api/v1/workspaces/{workspace_id}/members` | List members |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Add member |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Remove member |
| POST | `/api/v1/workspaces/{workspace_id}/invites` | Invite member |
| POST | `/api/v1/workspaces/invites/{token}/accept` | Accept invite |
| GET | `/api/v1/workspaces/{workspace_id}/settings` | Get settings |
| PUT | `/api/v1/workspaces/{workspace_id}/settings` | Update settings |

---

## Anomaly Detection

Base path: `/api/v1/anomaly`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/anomaly/detect` | Detect anomalies |
| POST | `/api/v1/anomaly/learn-baseline` | Learn baseline |
| GET | `/api/v1/anomaly/prediction-drift` | Prediction drift |
| GET | `/api/v1/anomaly/latency-spike` | Latency spike check |
| GET | `/api/v1/anomaly/model/{model_id}/anomalies` | Model anomalies |

---

## Feature Importance

Base path: `/api/v1/features`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/features/analyze` | Analyze feature drift |
| GET | `/api/v1/features/importance/{model_id}` | Feature importance |
| GET | `/api/v1/features/{model_id}/drift` | Feature drift breakdown |

---

## What-If Sandbox

Base path: `/api/v1/sandbox`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/sandbox/analyze` | Analyze what-if scenario |
| GET | `/api/v1/sandbox/models` | List sandbox models |

---

## Export

Base path: `/api/v1/export`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/export/models` | Export models |
| GET | `/api/v1/export/reflections` | Export reflections |
| GET | `/api/v1/export/alerts` | Export alerts |
| GET | `/api/v1/export/audit` | Export audit log |

---

## GraphQL

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/graphql` | GraphQL info |
| POST | `/api/v1/graphql` | Execute GraphQL query |

---

## WebSocket

| Method | Path | Description |
|--------|------|-------------|
| WS | `/sse/{model_id}` | Server-Sent Events stream |

---

## Error Codes

| Code | Description |
|------|-------------|
| AUTH_001 | Invalid API key |
| AUTH_002 | API key expired |
| AUTH_003 | Missing API key |
| AUTH_004 | Insufficient permissions |
| MODEL_001 | Model not found |
| MODEL_002 | Model already exists |
| MODEL_003 | Invalid model configuration |
| REFLECTION_001 | Invalid reflection data |
| REFLECTION_002 | Reflection quota exceeded |
| DRIFT_001 | Insufficient data for drift calculation |
| DRIFT_002 | Drift calculation timeout |
| ALERT_001 | Alert not found |
| ALERT_002 | Invalid alert configuration |
| RATE_001 | Rate limit exceeded |
| RATE_002 | Daily quota exceeded |
| VALIDATION_001 | Invalid input |
| VALIDATION_002 | Missing required field |