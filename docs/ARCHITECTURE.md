# Architecture

## System Design

Drift is a monorepo containing three services, a PostgreSQL database, Redis cache, and a full observability stack.

```
                         ┌─────────────────────────────────────────────────────────┐
                         │                    Drift Platform                        │
                         │                                                         │
  User / App             │  ┌──────────┐         ┌──────────────┐                  │
       │                 │  │ Frontend │         │  Model API   │                  │
       │   TLS           │  │ Next.js  │────────►│   FastAPI    │                  │
       ├────────────────►│  │   :3000  │  HTTP   │    :8000     │                  │
       │                 │  └──────────┘         └──────┬───────┘                  │
       │                 │                              │                          │
       │                 │        ┌─────────────────────┼────────────────────┐     │
       │                 │        │                     │                    │     │
       │                 │        ▼                     ▼                    ▼     │
       │                 │  ┌──────────┐        ┌──────────┐        ┌──────────┐  │
       │                 │  │PostgreSQL│        │  Redis   │        │Prometheus│  │
       │                 │  │   :5432  │        │   :6379  │        │  :9090   │  │
       │                 │  └──────────┘        └──────────┘        └────┬─────┘  │
       │                 │                                               │        │
       │                 │                     ┌─────────────────────────┤        │
       │                 │                     │            │            │        │
       │                 │                     ▼            ▼            ▼        │
       │                 │              ┌──────────┐  ┌─────────┐  ┌────────┐    │
       │                 │              │Alertmgr  │  │ Grafana │  │ Tempo  │    │
       │                 │              │  :9093   │  │  :3001  │  │ :4317  │    │
       │                 │              └──────────┘  └─────────┘  └────────┘    │
       │                 │                                                        │
       │                 │              ┌─────────────────────────┐               │
       │                 │              │    Monitoring Job       │               │
       │                 │              │  Evidently AI :8001     │               │
       │                 │              └─────────────────────────┘               │
                         └─────────────────────────────────────────────────────────┘
```

---

## Service Responsibilities

### Frontend (Next.js 14)

| Responsibility | Implementation |
|----------------|----------------|
| Routing | App Router with `page.tsx` files under `src/app/` |
| Auth | Supabase Auth + custom JWT context provider |
| State | React Context (auth, theme) + local state (components) |
| Data fetching | `APIClient` singleton → `fetch()` with auto-retry and token refresh |
| Styling | Tailwind CSS with custom design tokens from `design/tokens.json` |
| Charts | Recharts with LTTB downsampling for large datasets |

**Key routes:**
| Route | Purpose |
|-------|---------|
| `/` | Marketing landing page |
| `/dashboard` | Main monitoring dashboard (metrics, charts, A/B testing) |
| `/health` | Non-technical health view with plain English |
| `/onboarding` | 3-step onboarding wizard for new users |
| `/llm` | LLM monitoring (cost, latency, quality) |
| `/models` | Model registry management |
| `/login` | Auth (OAuth, magic link, credentials) |

**Key components:**
| Component | Purpose |
|-----------|---------|
| `components/health/` | Health view components |
| │ ├── `PlatformHealthHeader.tsx` | Overall platform health header |
| │ ├── `ModelHealthCard.tsx` | Per-model health card |
| │ └── `HealthToggle.tsx` | Technical/Health view toggle |
| `components/onboarding/` | Onboarding wizard components |
| │ ├── `OnboardingProgress.tsx` | 3-step progress indicator |
| │ ├── `ConnectionStep.tsx` | Model connection (SDK/API) |
| │ ├── `ReferenceDataStep.tsx` | CSV upload & schema detection |
| │ └── `CompletionStep.tsx` | Success & confetti |
| `components/dashboard/` | Dashboard redesign components |
| │ ├── `ModelHealthRing.tsx` | SVG circular progress ring |
| │ ├── `TimeRangePicker.tsx` | Time range selector (1h/6h/24h/7d/30d) |
| │ ├── `DriftTimeline.tsx` | Drift events timeline |
| │ └── `AnimatedMetricCard.tsx` | Count-up animation cards |

### Model API (FastAPI)

| Responsibility | Implementation |
|----------------|----------------|
| Prediction | scikit-learn LogisticRegression on Iris dataset |
| Auth | JWT (python-jose) + API keys + Supabase (optional) |
| Rate limiting | slowapi (per-IP) + custom middleware (per-key) |
| Metrics | Prometheus client (counters, histograms, gauges) |
| Database | psycopg2 (legacy) + SQLAlchemy (production) |
| Cache | Redis with connection pooling |
| Tracing | OpenTelemetry with OTLP exporter → Tempo |
| Logging | structlog + JSON format with trace ID injection |

**Module dependency graph:**
```
main.py
  ├── config.py          (shared state, env vars)
  ├── database.py        (psycopg2 connection)
  ├── cache.py           (Redis connection)
  ├── security.py        (JWT, API keys)
  ├── security_config.py (production config, Vault)
  ├── middleware.py       (trace context, CSRF)
  ├── observability.py   (OpenTelemetry, logging)
  ├── drift_api.py       (Celery-based drift detection)
  ├── recommendations.py (AI recommendations engine)
  ├── routers/
  │   ├── health.py       → config, database, cache
  │   ├── health_view.py  → Health view (non-technical)
  │   ├── prediction.py   → config, database, cache, exceptions, schemas
  │   ├── metrics.py      → config, database, schemas
  │   ├── alerts.py       → config, database, schemas
  │   ├── models.py       → config (health-score, recommendations)
  │   ├── distribution.py  → config, database
  │   ├── ab_testing.py    → config, database
  │   ├── ingest.py        → SDK prediction ingestion
  │   └── llm_monitoring.py → LLM cost/latency tracking
  └── schemas/            (pure Pydantic models, no dependencies)
```

### Monitoring Job (Evidently AI)

| Responsibility | Implementation |
|----------------|----------------|
| Drift detection | Evidently AI DataDriftPreset, RegressionPreset |
| Multi-test drift | KS, Chi-Squared, Wasserstein, Jensen-Shannon per feature |
| Online drift | ADWIN, DDM, EDDM streaming detectors |
| Metrics export | Prometheus client on port 8001 |
| Alerting | Slack webhooks, SMTP email, PagerDuty, Teams |
| Auto-retrain | Conditional retraining when accuracy < threshold |
| Task queue | Celery with Redis backend |

---

## Data Flow

### Prediction Flow
```
Client → POST /predict → FastAPI
  │
  ├── Validate input (Pydantic: range checks, NaN detection)
  ├── Rate limit check (slowapi)
  ├── Auth check (optional API key or JWT)
  ├── model.predict(features) → sklearn pipeline
  │
  ├── Record to PostgreSQL (predictions table, partitioned by date)
  ├── Record to CSV (predictions.csv, fallback)
  ├── Cache result (Redis, TTL=300s)
  ├── Increment Prometheus counters
  │
  └── Return PredictionResponse
```

### Monitoring Flow
```
Monitor Loop (every 300s)
  │
  ├── Load reference data (reference.csv)
  ├── Load current predictions (predictions.csv or PostgreSQL)
  ├── Run Evidently drift reports
  │   ├── DataDriftPreset → per-feature KS/Chi2/WS/JS tests
  │   ├── ClassificationPreset → accuracy, precision, recall, F1
  │   └── RegressionPreset → MAE, RMSE, R2
  │
  ├── Push metrics to Prometheus pushgateway (port 8001)
  ├── Evaluate alert rules
  │   ├── Prometheus evaluates recording rules + alert rules
  │   ├── Alertmanager receives firing alerts
  │   └── Routes to receivers (Slack, Email, PagerDuty)
  │
  └── Save HTML/JSON reports to /reports/
```

### Auth Flow
```
Client → POST /auth/login → FastAPI
  │
  ├── authenticate_user(username, password)
  │   └── Verify against DEFAULT_USERS (bcrypt hash)
  │
  ├── create_access_token(sub, scopes) → JWT HS256 (30min expiry)
  ├── create_refresh_token(sub) → JWT HS256 (7 day expiry)
  │
  └── Return TokenResponse

Client → Authenticated Request
  │
  ├── Extract Bearer token from Authorization header
  ├── verify_token(token) → decode JWT, check exp, iss, aud
  └── Attach user to request
```

---

## Database Schema

10 tables with range partitioning on time-series tables.

```
users ─────────────────┐
  │                    │
api_keys ──────────────┤ FK: user_id
  │                    │
predictions ───────────┤ FK: user_id, api_key_id
  │ (partitioned by    │
  │  created_at        │
  │  quarterly)        │
  │                    │
model_versions ────────┤
  │                    │
monitoring_metrics ────┤ (partitioned by timestamp quarterly)
  │                    │
alerts ────────────────┤
  │                    │
alert_rules ───────────┤
  │                    │
ab_experiments ────────┤
  │                    │
ab_predictions ────────┤ FK: experiment_id
  │                    │
audit_logs ────────────┘ FK: user_id, api_key_id
```

**Partitioning strategy:** `predictions` and `monitoring_metrics` are range-partitioned by quarter. Each quarter gets its own table (e.g., `predictions_2024_q1`). A `DEFAULT` partition catches any data outside defined ranges.

**Key indexes:**
- `predictions`: prediction_uuid, user_id, model_version, request_id
- `monitoring_metrics`: metric_name, timestamp
- `alerts`: alert_name, status, fired_at
- `audit_logs`: (user_id, timestamp), (action, timestamp)

---

## Infrastructure

### Docker Compose Services

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `model_api` | Custom (Python 3.11) | 8000 | FastAPI backend |
| `frontend` | Custom (Node 18) | 3000 | Next.js frontend |
| `monitoring_job` | Custom (Python 3.11) | 8001 | Evidently monitoring |
| `postgres` | postgres:15-alpine | 5432 | Database |
| `redis` | redis:7-alpine | 6379 | Cache |
| `prometheus` | prom/prometheus | 9090 | Metrics collection |
| `alertmanager` | prom/alertmanager | 9093 | Alert routing |
| `grafana` | grafana/grafana | 3001 | Dashboards |
| `tempo` | grafana/tempo | 4317/16686 | Distributed tracing |
| `nginx` | nginx:1.25-alpine | 80/443 | Reverse proxy (prod) |
| `pushgateway` | prom/pushgateway | 9091 | Metrics push (prod) |

### Kubernetes Resources

| File | Resource |
|------|----------|
| `namespace.yaml` | Namespace definition |
| `configmap.yaml` | Application configuration |
| `model-api-deployment.yaml` | Model API deployment + service |
| `monitoring-deployment.yaml` | Monitoring service deployment |
| `frontend-deployment.yaml` | Frontend deployment + service |
| `celery-deployment.yaml` | Celery worker deployment |
| `pdb.yaml` | Pod Disruption Budget |
| `rollout.yaml` | Rollout strategy |
| `vault-policy.hcl` | Vault secrets policy |
| `production/values.yaml` | Production Helm values |

### Network Flow (Production)
```
Internet → Nginx (:443/TLS) → model_api (:8000)
                            → frontend (:3000)
                            → grafana (:3001)

model_api → postgres (:5432)
model_api → redis (:6379)
model_api → prometheus (:9090)

monitoring_job → prometheus pushgateway (:9091)

prometheus → alertmanager (:9093) → Slack/Email/PagerDuty

model_api → tempo (:4317) [OpenTelemetry traces]
```
