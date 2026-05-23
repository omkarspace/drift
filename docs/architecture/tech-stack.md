# Tech Stack

Darpan is built on a modern, production-ready technology stack combining FastAPI, Next.js, PostgreSQL, and Grafana.

## Overview

| Layer | Technology | Purpose |
|-------|------------|---------|
| Backend | FastAPI (Python 3.10) | REST API, ML inference |
| Frontend | Next.js 14 + Tailwind v4 | Web dashboard |
| Database | PostgreSQL 15 | Primary data store |
| Cache | Redis 7 | Rate limiting, caching |
| Metrics | Prometheus | Time-series metrics |
| Visualization | Grafana | Dashboards |
| ML Pipeline | Evidently AI | Drift detection (separate `monitoring/` service) |
| Container | Docker + Docker Compose | Dev/Prod deployment |
| Orchestration | Kubernetes (EKS) | Production deployment |

## FastAPI Backend (`model_api/`)

### Entry Point
```
model_api/app/main.py
```

### Port
```
8000
```

### Key Dependencies
- FastAPI >=0.104.0
- Pydantic >=2.0.0
- SQLAlchemy (ORM)
- Alembic (migrations)
- psycopg2-binary (PostgreSQL driver)
- redis-py (cache client)
- python-jose + passlib (JWT + password hashing)
- Prometheus Client
- Celery (background tasks)

### Routers (20+ endpoints, 90 routes)
- `/api/v1/health` - Health checks
- `/api/v1/models` - Model management
- `/api/v1/reflection` - Drift detection (Mirror Differential)
- `/api/v1/alerts` - Alert configuration
- `/api/v1/metrics` - Prometheus metrics
- `/api/v1/workspaces` - Multi-tenant workspaces
- `/api/v1/api-keys` - API key management
- `/api/v1/webhooks` - Webhook configuration
- `/api/v1/notifications` - Notification channels
- `/api/v1/audit-log` - Audit trail
- `/api/v1/model-health` - Model health monitoring
- `/api/v1/llm-monitoring` - LLM quality metrics
- `/api/v1/what-if-sandbox` - What-If analysis
- `/api/v1/anomaly` - Anomaly detection
- `/api/v1/feature-importance` - Feature importance
- `/api/v1/export` - Data export
- `/api/graphql` - GraphQL endpoint
- `/api/v1/remediation` - Automated remediation

### Development
```bash
# Start with Docker
docker compose up model_api

# Or run locally
cd model_api
uvicorn app.main:app --reload --port 8000
```

## Next.js Frontend (`frontend/`)

### Port
```
3000
```

### Key Dependencies
- Next.js 14.2.35
- Tailwind CSS v4
- Clerk (authentication)
- Supabase (database)
- Recharts (visualization)
- Framer Motion (animations)
- Radix UI (dialog, label, select, separator, switch, tabs, tooltip)
- Zustand (state management)
- Lucide React (icons)
- Sonner (toast notifications)
- class-variance-authority + clsx + tailwind-merge (UI utilities)
- next-themes (theme switching)

### Pages Structure
```
frontend/
├── app/
│   ├── (app)/
│   │   ├── page.tsx          # Dashboard
│   │   ├── layout.tsx        # App layout
│   │   ├── models/           # Model management
│   │   ├── alerts/           # Alert rules
│   │   ├── audit/            # Audit log
│   │   ├── health/           # Model health
│   │   └── settings/         # Settings
│   └── (auth)/               # Auth pages
├── components/               # React components
└── lib/                      # Utilities
```

### Development
```bash
cd frontend
npm run dev
# Access: http://localhost:3000
```

### Environment Variables
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_PROMETHEUS_URL=http://localhost:9090
```

## PostgreSQL

### Port
```
5432
```

### Database
```
mlmonitoring
```

### Migrations
```
model_api/alembic/
```

### Initialization
```bash
# Run migrations
cd model_api
alembic upgrade head

# Create migration
alembic revision --autogenerate -m "description"
```

## Redis

### Port
```
6379
```

### Use Cases
- Rate limiting (per workspace)
- Session caching
- API response caching

## Prometheus

### Port
```
9090
```

### Scrape Targets
- `model_api:8000` - API metrics (docker-compose.yml)
- `api:8000` - API metrics (docker-compose.prod.yml)
- `monitoring` - Drift detection jobs

### Config
```
prometheus/prometheus.yml
```

## Grafana

### Port
```
3001
```

### Default Credentials
- Username: `admin`
- Password: `admin`

### Dashboards
```
grafana/dashboards/
```

## Docker Services

### Development Stack
```bash
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d
```

### Services
| Service | Image | Ports |
|---------|-------|-------|
| postgres | postgres:15-alpine | 5432 |
| redis | redis:7-alpine | 6379 |
| model_api | custom | 8000 |
| frontend | custom | 3000 |
| prometheus | prom/prometheus:latest | 9090 |
| grafana | grafana/grafana:latest | 3001 |

Note: Alertmanager is referenced in `prometheus.yml` but not defined as a compose service. It must be deployed separately or enabled manually.

## Kubernetes (Production)

### EKS Deployment
```
kubernetes/
├── production/
│   ├── argocd-apps.yaml
│   ├── ingress.yaml       # ALB-based
│   └── ...
├── darpan-rollback.yaml
├── darpan-mcp.yaml
├── celery-deployment.yaml
└── vault-policy.hcl
```

### Components
- Ingress (AWS ALB)
- ArgoCD (GitOps deployments)
- Celery workers (background processing)
- MCP server (AI agent integration)
- Vault policies (secret management)

## Monitoring Pipeline (Separate Service)

Drift detection runs in the `monitoring/` service (not the FastAPI backend):

| Component | Tech | Purpose |
|-----------|------|---------|
| Monitoring jobs | Evidently AI | Drift detection |
| Retraining trigger | Custom | Auto-remediation |
| Registry integration | Weights & Biases, MLflow | Model registry |
| Alert channels | PagerDuty, Teams, Slack, email | Notifications |

## Development Commands

```bash
# Start full dev stack
./scripts/dev-start.sh

# Run tests
cd model_api && pytest

# Run linter
pre-commit run --all-files

# Build frontend
cd frontend && npm run build
```

## Environment Files

| Environment | Location | Purpose |
|-------------|----------|---------|
| Development | `model_api/.env.dev` | Local dev |
| Production | `model_api/.env` | Production |
| Template | `.env.example` | Variable reference |
