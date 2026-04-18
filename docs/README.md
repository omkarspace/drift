# Darpan — The Reflexive ML Monitoring Mirror

Darpan (Hindi for "Mirror") is a state-of-the-art platform for reflexive ML model monitoring. It provides a precise, undistorted reflection of your models' behavior, detecting data distortion, concept drift, and accuracy decay before they impact production performance. Get high-fidelity dashboards, real-time pulse metrics, and multi-channel alerts when your mirror limits are crossed.

---

## Quickstart

```bash
# 1. Clone and configure
cp .env.example .env

# 2. Start all services
docker-compose up -d

# 3. Open the dashboard
open http://localhost:3000
```

The API runs at `http://localhost:8000` with Swagger docs at `/docs`.

---
## Architecture: The Reflexive Observer

Darpan observes model signals through a provider-agnostic intelligence layer, reflecting metrics through a unified monitoring pipeline.

```
Client App / SDK
       │
       ▼ (Signals / Predictions)
┌─────────────┐    TLS    ┌─────────────┐    ┌──────────────┐
│  Frontend   │◄─────────►│    Nginx    │───►│  Model API   │
│ (Next.js 16)│           │   (Prod)    │    │  (FastAPI)   │
└─────────────┘           └─────────────┘    └──────┬───────┘
                                                    │
                                    ┌───────────────┼───────────────┐
                                    ▼               ▼               ▼
                              ┌──────────┐   ┌──────────┐   ┌─────────────┐
                              │PostgreSQL│   │  Redis   │   │  Prometheus │
                              │   15     │   │    7     │   │  + Grafana  │
                              └──────────┘   └──────────┘   └─────────────┘
                                                                    │
                                                         ┌──────────┴──────────┐
                                                         ▼                     ▼
                                                  ┌─────────────┐    ┌──────────────┐
                                                  │Alertmanager │    │    Tempo     │
                                                  │(Recipients) │    │  (Tracing)   │
                                                  └─────────────┘    └──────────────┘

┌─────────────────┐    Port 8001
│ Reflection Job  │◄──────── Prometheus scrapes for distortion/accuracy metrics
│ (Evidently/River)│
└─────────────────┘
```                  ┌─────────────┐    ┌──────────────┐
                                            │Alertmanager │    │   Tempo      │
                                            │(Slack/Email)│    │(Distributed  │
                                            └─────────────┘    │  Tracing)    │
                                                               └──────────────┘

┌─────────────────┐    Port 8001
│ Monitoring Job  │◄──────── Prometheus scrapes for drift/accuracy metrics
│ Evidently AI    │
└─────────────────┘
```

---

## Features

### Model Monitoring
- **Data drift detection** — KS test, Chi-Squared, Wasserstein, Jensen-Shannon
- **Prediction drift** — Distribution shift tracking with KL divergence
- **Concept drift** — ADWIN, DDM, EDDM streaming detectors
- **Accuracy decay** — Rolling accuracy from feedback labels
- **Feature attribution** — Per-feature drift scores with stability analysis
- **Prediction distribution** — Class imbalance, entropy, reference vs current comparison

### Health & Recommendations
- **Health Score (0-100)** — Composite metric with drift/accuracy/alert deductions
- **Plain English Dashboard** — Non-technical view with simple status messages
- **Automated Recommendations** — Action items ranked by priority and impact
- **Metric Label Mappings** — KL divergence → "Prediction distribution shift", etc.

### Onboarding
- **3-Step Wizard** — Connect model → Upload reference → View dashboard
- **Demo Mode** — Pre-loaded Iris classifier for quick evaluation
- **Connection Test** — Verify SDK/API connectivity before proceeding
- **Auto-detection** — Analyze CSV files for feature types

### Alerting
- **21 Prometheus alert rules** — SLO burn-rate, drift, accuracy, latency, data quality
- **Multi-channel** — Slack, Email, PagerDuty, Microsoft Teams, Webhooks
- **Custom alert rules** — User-defined metric/condition/threshold via UI
- **Alert lifecycle** — Firing → Acknowledged → Resolved

### A/B Testing
- **Experiment management** — Create experiments with traffic split control
- **Statistical significance** — Chi-squared test with p-value and confidence
- **Accuracy comparison** — Side-by-side model performance

### LLM Monitoring (NEW)
- **Cost Tracking** — Monitor and project LLM usage costs
- **Latency Metrics** — P50, P95, P99 response times
- **Quality Indicators** — User feedback, flagging rates
- **Provider Support** — OpenAI, Anthropic, Google, Azure OpenAI

### Explainability (Coming Soon)
- **SHAP Values** — Feature importance for every prediction
- **Visualizations** — Horizontal bar charts and waterfall diagrams
- **Global Attribution** — Aggregate feature importance across predictions

### Observability
- **Prometheus metrics** — Request count, latency histograms, prediction class counters
- **Grafana dashboards** — Pre-configured with auto-provisioned datasources
- **Distributed tracing** — OpenTelemetry → Tempo (Jaeger UI at port 16686)
- **Structured logging** — JSON format with trace/span ID injection

### Security
- **JWT authentication** — HS256 access tokens (30min) + refresh tokens (7 days)
- **API keys** — SHA-256 hashed, scoped permissions, expiration
- **Supabase Auth** — OAuth (Google, GitHub, Apple, Discord, Twitter), magic link
- **RBAC** — 5 roles (admin, data_scientist, analyst, viewer, service) with 13 granular permissions
- **Security headers** — HSTS, CSP, X-Frame-Options, nosniff, XSS protection
- **Rate limiting** — Per-IP (slowapi) + per-API-key (custom middleware)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16.2.0 (App Router), React 19, TypeScript 5.7 |
| **UI** | Tailwind CSS 4.2.0, Radix UI, shadcn/ui, Framer Motion |
| **Charts** | Recharts 2.15 |
| **State** | React Context + @tanstack/react-query |
| **Auth** | Supabase Auth + JWT (python-jose) + API Keys |
| **Backend** | FastAPI, Pydantic 2, uvicorn |
| **ML Intelligence** | Evidently AI, River (Streaming), scikit-learn |
| **Database** | PostgreSQL 15 |
| **Cache** | Redis 7 |
| **Monitoring** | Prometheus, Grafana, Alertmanager |
| **Tracing** | OpenTelemetry → Grafana Tempo |
| **Testing** | Playwright (E2E), pytest (Unit/Integration) |
| **Infra** | Docker, Docker Compose, Kubernetes, Nginx |

---

## Project Structure

```
drift/
├── frontend/                    # Next.js application
│   └── src/
│       ├── app/                 # Routes (/, /dashboard, /health, /onboarding, /llm, /models, /login)
│       │   ├── dashboard/      # Main dashboard
│       │   ├── health/          # Health view (plain English)
│       │   ├── onboarding/      # 3-step onboarding wizard
│       │   ├── llm/             # LLM monitoring
│       │   └── login/           # Authentication
│       ├── components/
│       │   ├── health/          # Health view components
│       │   │   ├── PlatformHealthHeader.tsx
│       │   │   ├── ModelHealthCard.tsx
│       │   │   └── HealthToggle.tsx
│       │   ├── onboarding/      # Onboarding components
│       │   │   ├── OnboardingProgress.tsx
│       │   │   ├── ConnectionStep.tsx
│       │   │   ├── ReferenceDataStep.tsx
│       │   │   └── CompletionStep.tsx
│       │   ├── dashboard/      # Dashboard components (new)
│       │   │   ├── ModelHealthRing.tsx
│       │   │   ├── TimeRangePicker.tsx
│       │   │   ├── DriftTimeline.tsx
│       │   │   └── AnimatedMetricCard.tsx
│       │   ├── alerts/         # Alert configuration, history, drilldown
│       │   ├── predictions/    # Playground, distribution, tester
│       │   ├── models/         # Model selector, A/B testing
│       │   ├── charts/         # Drift chart, confusion matrix, attribution
│       │   └── ui/             # shadcn/ui primitives
│       ├── types/              # Shared TypeScript interfaces
│       ├── fixtures/           # Mock/sample data
│       └── lib/                # API client, auth, constants, utilities
│
├── model_api/                   # FastAPI backend
│   └── app/
│       ├── main.py             # App entry, middleware, router wiring
│       ├── config.py           # Shared config and mutable state
│       ├── database.py         # PostgreSQL connection helpers
│       ├── cache.py            # Redis helpers
│       ├── security.py         # JWT auth, API key management
│       ├── security_config.py  # Production security config, Vault
│       ├── security_headers.py # Security headers middleware
│       ├── middleware.py       # Trace context, CSRF
│       ├── observability.py   # OpenTelemetry, structured logging
│       ├── supabase_auth.py   # Supabase JWT + RBAC
│       ├── drift_api.py       # Async drift detection (Celery)
│       ├── model_registry.py  # Dynamic model loading
│       ├── recommendations.py  # AI recommendations engine
│       ├── routers/           # API route handlers
│       │   ├── health.py      # Health check endpoints
│       │   ├── health_view.py # Health view (non-technical)
│       │   ├── models.py      # Model management
│       │   ├── prediction.py  # Prediction endpoints
│       │   ├── metrics.py     # Metrics endpoints
│       │   ├── alerts.py      # Alert management
│       │   ├── llm_monitoring.py # LLM monitoring
│       │   ├── ingest.py     # SDK prediction ingestion
│       │   └── ab_testing.py # A/B testing
│       └── schemas/            # Pydantic models
│
├── sdk/                       # Python SDK package
│   ├── drift_sdk/            # Main package
│   │   ├── __init__.py
│   │   ├── client.py         # DriftClient
│   │   ├── decorators.py     # @monitor decorator
│   │   ├── utils.py         # Feature serialization
│   │   └── integrations/    # Framework wrappers
│   │       ├── sklearn.py
│   │       ├── xgboost.py
│   │       ├── pytorch.py
│   │       └── huggingface.py
│   └── setup.py
│
├── monitoring/                # Evidently monitoring service
│   ├── evidently_job.py         # Core monitoring loop
│   ├── drift_detector.py        # Multi-test drift detection
│   ├── online_drift_detector.py # Streaming drift (ADWIN, DDM)
│   └── celery_tasks.py          # Async Celery tasks
│
├── postgres/init/               # Database schema (10 tables)
├── prometheus/                  # Prometheus config + 21 alert rules
├── alertmanager/                # Alertmanager config (6 receivers)
├── grafana/                     # Grafana provisioning + dashboards
├── tempo/                       # Tempo tracing config
├── nginx/                       # Nginx reverse proxy config
├── kubernetes/                  # K8s deployments, configmaps, policies
├── scripts/                     # Utility scripts
├── tests/                       # Test suites
├── docker-compose.yml           # Development orchestration (8 services)
├── docker-compose.prod.yml      # Production orchestration (11 services)
└── .env.example                 # All environment variables
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [API Reference](API.md) | All 52 endpoints with request/response schemas |
| [Architecture](ARCHITECTURE.md) | System design, data flow, component relationships |
| [Deployment](DEPLOYMENT.md) | Docker, Kubernetes, production deployment |
| [Configuration](CONFIGURATION.md) | 100+ environment variables with defaults |
| [Contributing](CONTRIBUTING.md) | Development setup, code conventions, PR workflow |

---

## License

MIT
