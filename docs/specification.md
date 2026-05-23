# Darpan ML Platform Specification

## Version 1.0.0

## Overview

Darpan is an ML observability platform for detecting model drift, monitoring quality metrics, and automating remediation. Built for teams that need SOC2 compliance, self-hosted deployment, and AI agent integration.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                     │
│  Dashboard | Models | Alerts | Health | Audit | Settings     │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    FastAPI Backend                          │
│  Reflections | Alerts | LLM-Judge | What-If | Audit         │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                   PostgreSQL + Redis                        │
│  Models | Reflections | Alerts | Audit | Cache               │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. SDK (`sdk/darpan_sdk/`)

| Module | Purpose |
|--------|---------|
| `__init__.py` | Main entry: `Darpan` class |
| `client.py` | HTTP client for API |
| `reflection.py` | Reflection data models |
| `pii.py` | PII detection & scrubbing (12 patterns) |
| `auto_patch.py` | Zero-config monkey-patching |
| `telemetry.py` | OpenTelemetry integration |

**Quick Start:**
```python
import darpan
from darpan_sdk import DarpanMirror

# Option A: Zero-config auto-patch
mirror = darpan.init(api_url="http://localhost:8000", model_id="my-model")

# Option B: Direct client
mirror = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")

mirror.log_reflection(
    features={"age": 35, "tenure": 24},
    prediction={"class": "churn"},
    actual={"class": "churn"}
)
```

### 2. Backend (`model_api/app/routers/`)

| Router | Description |
|--------|-------------|
| `models.py` | CRUD for models |
| `reflection.py` | Log predictions, drift check, feedback |
| `alerts.py` | Alert management |
| `health.py` | System and model health checks |
| `api_keys.py` | API key management |
| `webhooks.py` | Webhook configuration |
| `notifications.py` | Real-time notifications |
| `audit_log.py` | Audit trail |
| `metrics.py` | Prometheus metrics |
| `workspaces.py` | Workspace management |
| `export.py` | Data export |
| `llm_monitoring.py` | LLM-as-judge, RAG metrics |
| `what_if_sandbox.py` | Pre-deployment prediction |
| `model_health.py` | Model health monitoring |
| `graphql.py` | GraphQL API |
| `websocket.py` | Real-time WebSocket |
| `anomaly.py` | Anomaly detection |
| `feature_importance.py` | Feature importance analysis |
| `ab_testing.py` | A/B testing |
| `analytics.py` | Advanced analytics |
| `distribution.py` | Distribution analysis |
| `ingest.py` | Batch data ingestion |
| `data_profile.py` | Data profiling |
| `data_lineage.py` | Data lineage tracking |
| `data_residency.py` | Data residency compliance |
| `remediation.py` | Auto-remediation actions |
| `guardrails_demo.py` | Guardrails demo |
| `unstructured_drift.py` | Unstructured/text drift |
| `frontend_logs.py` | Frontend log ingestion |
| `health_view.py` | Health dashboard view |
| `audit.py` | Audit log queries |

### 3. Frontend (`frontend/app/`)

| Page | Features |
|------|----------|
| `dashboard/page.tsx` | Drift chart, alerts, metrics |
| `models/page.tsx` | Model list with status |
| `models/new/page.tsx` | 3-step registration |
| `alerts/page.tsx` | Alert list |
| `alerts/rules/page.tsx` | Alert rules config |
| `health/page.tsx` | System + model health |
| `audit/page.tsx` | Compliance audit log |
| `settings/page.tsx` | API keys, webhooks |
| `landing/page.tsx` | Marketing page |

### 4. MCP Server (`mcp-server/`)

8 MCP tools for AI agents (see [agentic-reasoning.md](architecture/agentic-reasoning.md)):
- `darpan_list_reflectors` - List monitored models
- `darpan_get_fidelity_report` - Get drift report
- `darpan_trigger_reflection` - Trigger new analysis
- `darpan_get_reflection_history` - Historical trends
- `darpan_get_model_health` - Health status + metrics
- `darpan_get_alerts` - Active alerts filtered
- `darpan_trigger_retraining` - Trigger GitHub Actions
- `get_drift_status` — Coming Soon

## API Specification

### Authentication

- **API Keys**: `Authorization: Bearer dk_xxx`
- **SDK**: Pass `api_key` to `init()`
- **Frontend**: Clerk/Supabase auth

### Rate Limits

| Tier | Requests/min | Requests/day |
|------|-------------|--------------|
| Free | 60 | 10,000 |
| Pro | 300 | 100,000 |
| Enterprise | Unlimited | Unlimited |

### Endpoints

```
GET  /api/v1/models              # List models
POST /api/v1/models              # Create model
GET  /api/v1/models/{id}         # Get model
POST /api/v1/reflections         # Log prediction
GET  /api/v1/reflections?model=  # Query reflections
GET  /api/v1/drift/{model_id}    # Get drift score
POST /api/v1/alerts              # Create alert
GET  /api/v1/health              # System health
GET  /api/v1/audit               # Audit log
```

## Data Models

### Model
```python
{
  "id": "model_xxx",
  "name": "Churn Prediction v2",
  "type": "Classification",
  "framework": "sklearn",
  "status": "active|drift|inactive",
  "drift_score": 0.15,
  "created_at": "2024-01-01T00:00:00Z"
}
```

### Reflection
```python
{
  "id": "ref_xxx",
  "model_id": "model_xxx",
  "prediction": {"class": "churn", "probability": 0.85},
  "features": {"age": 35, "tenure": 24},
  "actual": {"class": "churn"},
  "timestamp": "2024-01-01T00:00:00Z",
  "latency_ms": 45
}
```

### Alert
```python
{
  "id": "alert_xxx",
  "model_id": "model_xxx",
  "type": "drift_detected|model_degraded",
  "severity": "info|warning|critical",
  "message": "Drift score exceeded threshold",
  "acknowledged": false,
  "created_at": "2024-01-01T00:00:00Z"
}
```

## Drift Detection

### Algorithms

| Method | Description | Use Case |
|--------|-------------|----------|
| Population Stability Index (PSI) | Compare distributions | Categorical features |
| KL Divergence | Distribution shift | Numerical features |
| Kolmogorov-Smirnov | Feature-level drift | Numerical features |
| LLM-as-Judge | Semantic drift | Text/NLP models |

### Thresholds

| Severity | Drift Score | Action |
|----------|-------------|--------|
| Info | 0.0 - 0.1 | Log only |
| Warning | 0.1 - 0.2 | Notify |
| Critical | 0.2+ | Auto-remediate |

## PII Scrubbing

12 patterns detected:
- Email addresses
- Phone numbers
- SSN
- Credit card numbers
- IP addresses
- Names
- Addresses
- Dates of birth
- Medical record numbers
- License plate numbers
- Passport numbers
- Driver's license numbers

## Deployment

### Self-Hosted

```bash
# Or manual (from model_api/ directory)
pip install darpan-sdk
cd model_api
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Requirements

- PostgreSQL 15+
- Redis 7+
- Python 3.10+
- Node.js 18+

## Security

- SOC2 compliant with PII scrubbing
- Audit logging for all actions
- API key rotation
- HMAC-signed webhooks
- RBAC workspaces (Phase 3)

## Pricing

| Plan | Price | Features |
|------|-------|----------|
| Self-hosted | Free | Everything |
| Cloud Free | $0 | 10K predictions/day |
| Pro | $49/mo | Unlimited + Slack |
| Enterprise | Custom | SSO + SLA |

## Roadmap

### v1.1 (Q2 2024)
- [ ] Multi-tenancy with workspaces
- [ ] RLS policies
- [ ] Team permissions

### v1.2 (Q3 2024)
- [ ] Real-time streaming
- [ ] Custom drift algorithms
- [ ] Plugin system

### v1.3 (Q4 2024)
- [ ] ML pipeline integration
- [ ] A/B testing
- [ ] Custom dashboards