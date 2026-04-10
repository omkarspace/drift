# ✨ Drift: Minimalist ML Model Monitoring


Monitor live ML model health: **data drift, concept drift, accuracy decay, and data quality**. Get **Grafana dashboards** and **Slack alerts** when thresholds are crossed.

A production-ready ML monitoring platform built with FastAPI, Evidently AI, Prometheus, and Grafana. Supports real-time model monitoring, drift detection, multi-model tracking, and comprehensive alerting.

## Table of Contents

1. [What's New (v2.0)](#-whats-new-v20)
2. [Features](#-features)
3. [Architecture](#-architecture)
4. [Quickstart](#-quickstart)
5. [Project Structure](#-project-structure)
6. [Component Details](#-component-details)
   - [Model API](#model-api---fastapi-backend)
   - [Monitoring Service](#monitoring-service---evidently)
   - [Frontend](#frontend---nextjs-dashboard)
   - [Database](#database---postgresql)
   - [Observability Stack](#observability-stack)
7. [API Reference](#-api-reference)
8. [Metrics Reference](#-metrics-reference)
9. [Alert Rules](#-alert-rules)
10. [Configuration](#-configuration)
11. [Deployment](#-deployment)
    - [Development](#development)
    - [Production](#production)
    - [Kubernetes](#kubernetes)
12. [Testing](#-testing)
13. [Security](#-security)
14. [Troubleshooting](#-troubleshooting)
15. [License](#-license)

---

## ✨ What's New (v2.1)

- ✅ **Multi-Tenant SaaS Foundation (NEW)**: Structural data isolation via PostgreSQL Row-Level Security (RLS).
- ✅ **Recursive PII Redaction (NEW)**: Automated scrubbing of PII/PHI (emails, phones, SSNs) before persistence.
- ✅ **Tenant-Aware Caching**: Redis namespacing ensures zero cross-tenant leak in high-speed lookups.
- ✅ **Professional App Shell** - SaaS-grade sidebar with persistent observability.
- ✅ **Modular Dashboard** - Tabbed monitoring with specialized views.
- ✅ **Settings Hub** - Interactive Webhook and API Key management.
- ✅ **🔄 Cross-Modal Analytics**: First-of-its-kind correlation between Tabular drift and LLM quality.
- ✅ **🛡️ Active Guardrails**: Real-time OOD and Safety checks to block suspicious inferences.
- ✅ **⚡ Performance v2**: Redis Sorted Sets for $O(\log N)$ retrieval and high-concurrency support.
- ✅ **🎨 Premium UI**: Animated glassmorphism dashboard with world-class aesthetics.
- ✅ **🤖 Lifecycle Automation**: Automatic retraining triggers via GitHub Actions.
- ✅ **Annotation Workflows** - Delayed ground truth support via Feedback Buffers.
- ✅ **Safe Evaluation** - Secure AST-based metric queries (RE: v2.0 eval vulnerability).
- ✅ **High-Performance Indexing** - Redis Sorted Sets for O(log N) drift history scaling.
- ✅ **Feature Auto-Discovery** - Dynamic dataset schema detection.
- ✅ **OTel Standardization** - Standardized OpenTelemetry context propagation.

---

## ✨ Features

### Core Monitoring
- **Data Drift Detection** - Detect distribution shifts in input features
- **Concept Drift Monitoring** - Track changes in the relationship between features and target
- **Performance Metrics** - Real-time accuracy, precision, recall, F1 scores
- **Data Quality Checks** - Missing values, type mismatches, anomalies
- **Per-Feature Analysis** - Individual drift scores for each input feature

### Health & Recommendations
- **Health Score (0-100)** - Composite metric with drift/accuracy/alert deductions
- **Plain English Dashboard** - Non-technical view with simple status messages
- **Automated Recommendations** - Action items ranked by priority and impact
- **Prediction Distribution Shift** - KL divergence with friendly labels

### LLM Monitoring (NEW)
- **Cost Tracking** - Monitor and project LLM usage costs
- **Latency Metrics** - P50, P95, P99 response times
- **Quality Indicators** - User feedback, flagging rates
- **Provider Support** - OpenAI, Anthropic, Google, Azure OpenAI

### Onboarding
- **3-Step Wizard** - Connect model → Upload reference → View dashboard
- **Demo Mode** - Pre-loaded Iris classifier for quick evaluation
- **Connection Test** - Verify SDK/API connectivity before proceeding
- **Auto-detection** - Analyze CSV files for feature types

### Observability
- **Prometheus Metrics** - Full observability with custom metrics
- **Grafana Dashboards** - Pre-configured monitoring dashboards
- **Alertmanager Integration** - Multi-channel alerts (Slack, Email, PagerDuty)
- **JSON Reports** - Detailed drift and quality reports

### API & Security
- **RESTful API** - FastAPI with OpenAPI documentation
- **Python SDK** - `pip install drift-sdk` for seamless integration
- **Multi-Tenant Isolation** - Postgres RLS + Redis namespacing for secure SaaS scaling
- **PII Protection** - Automatic recursive data scrubbing for predictions and logs
- **JWT Authentication** - Token-based authentication via Supabase or local providers
- **API Key Management** - Programmatic access with scoped keys and tenant-specific limits
- **Rate Limiting** - Protect against abuse with tenant-aware buckets
- **CORS Support** - Cross-origin requests with production whitelists

### Developer Experience
- **TypeScript Frontend** - Modern Next.js dashboard
- **Docker Compose** - One-command deployment
- **Kubernetes Ready** - Production manifests included
- **Database Migrations** - Alembic support
- **Comprehensive Tests** - Unit, integration, and load tests

### Explainability (Coming Soon)
- **SHAP Values** - Feature importance for every prediction
- **Visualizations** - Bar charts and waterfall diagrams
- **Global Attribution** - Aggregate feature importance across predictions

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client
      U[User / App]
    end

    subgraph API[Model API FastAPI]
      HEALTH[health]
      PRED[/POST /predict/]
      FEEDBACK[/POST /feedback/]
      METRICS[/GET /metrics/]
      MODEL_INFO[/GET /model/info/]
      AUTH[/auth/]
      KEYS[/keys/]
    end

    subgraph MON[Monitoring Job Evidently]
      EVD[Evidently Reports]
      FEATURE[Feature Drift]
      JSON[JSON Reports]
      PUSH[Prometheus Pushgateway]
      SLACK[Slack Webhook]
      MLFLOW[MLflow Registry]
    end

    subgraph OBS[Observability]
      PROM[Prometheus]
      AM[Alertmanager]
      GRAF[Grafana]
    end

    subgraph DATA[Data Layer (Tenant-Isolated)]
      POSTG[(PostgreSQL + RLS)]
      REDIS[(Redis Cache / Namespaced)]
    end

    U --> HEALTH
    U --> PRED
    U --> FEEDBACK
    U --> MODEL_INFO
    U --> AUTH
    U --> KEYS
    PRED --> METRICS
    METRICS --> PROM
    EVD --> FEATURE
    EVD --> JSON
    EVD --> PUSH
    EVD --> MLFLOW
    PUSH --> PROM
    PROM <--> GRAF
    PROM --> AM
    EVD --> SLACK
    PRED --> POSTG
    POSTG <--> REDIS

```

---

## 🚀 Quickstart

### Prerequisites
- Docker and Docker Compose
- Python 3.9+ (for local development)
- Node.js 18+ (for frontend development)

### 1. Clone and Setup

```bash
git clone <repository-url>
cd drift
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your settings
# Required for Slack alerts:
# SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

### 3. Start the Stack

```bash
# Development (all services)
docker compose up -d --build

# Or production mode
docker compose -f docker-compose.prod.yml up -d
```

### 4. Access Services

| Service | URL | Credentials |
|---------|-----|-------------|
| Model API | http://localhost:8000/docs | - |
| Frontend | http://localhost:3000 | - |
| Prometheus | http://localhost:9090 | - |
| Alertmanager | http://localhost:9093 | - |
| Pushgateway | http://localhost:9091 | - |

### 5. Test the API

```bash
# Make a prediction
curl -X POST http://localhost:8000/predict \
  -H 'Content-Type: application/json' \
  -d '{"sepal_length":5.1, "sepal_width":3.5, "petal_length":1.4, "petal_width":0.2}'

# Submit ground truth for accuracy tracking
curl -X POST http://localhost:8000/feedback \
  -H 'Content-Type: application/json' \
  -d '{"prediction_id": "<prediction_id>", "actual": 0}'

# Check health (platform status)
curl http://localhost:8000/health

# Get health score for a model (0-100)
curl http://localhost:8000/model/iris-classifier/health-score

# Get recommendations
curl http://localhost:8000/model/iris-classifier/recommendations

# Get all models health (simple view)
curl http://localhost:8000/health/models

# Log a prediction using SDK
curl -X POST http://localhost:8000/predict/log \
  -H 'Content-Type: application/json' \
  -d '{"model_id":"test-model","features":{"x":1.0,"y":2.0},"prediction":1}'

# Log an LLM request
curl -X POST http://localhost:8000/llm/log \
  -H 'Content-Type: application/json' \
  -d '{"model_id":"gpt4-cs","provider":"openai","prompt":"hello","response":"hi","prompt_tokens":5,"completion_tokens":3,"latency_ms":450}'

# Get LLM metrics
curl "http://localhost:8000/llm/gpt4-cs/metrics?window=24h"

# Get onboarding status
curl http://localhost:8000/onboarding/status

# Get model info
curl http://localhost:8000/model/info
```

### 6. Access Frontend Pages

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | http://localhost:3000/dashboard | Tabbed Monitoring Hub |
| **Settings** | http://localhost:3000/settings | API Keys & Webhooks Hub |
| **LLM Tracking**| http://localhost:3000/llm | Lexicon cost & quality |
| **Fleet Registry**| http://localhost:3000/models | Asset management |
| **Health View** | http://localhost:3000/health | Non-technical visual view |
| **UX Primitives**| http://localhost:3000/design-system| Component library showcase |

---

## 📁 Project Structure

```
.
├── docker-compose.yml          # Main Docker Compose (development)
├── docker-compose.prod.yml     # Production Docker Compose
├── .env.example               # Environment template
├── pytest.ini                  # Pytest configuration
│
├── model_api/                  # FastAPI backend service
│   ├── app/
│   │   ├── drift_api.py       # Drift detection endpoints (Celery)
│   │   ├── main.py            # Main application & endpoints
│   │   ├── security.py        # JWT, API keys, authentication
│   │   ├── security_config.py # Security configuration
│   │   ├── security_headers.py# HTTP security headers
│   │   ├── middleware.py      # Custom middleware
│   │   ├── model_registry.py  # Model loading & versioning
│   │   ├── observability.py   # Metrics & logging setup
│   │   ├── recommendations.py  # AI recommendations engine
│   │   ├── routers/           # API route handlers
│   │   │   ├── health.py       # Health check endpoints
│   │   │   ├── health_view.py  # Health view (non-technical)
│   │   │   ├── models.py       # Model management
│   │   │   ├── prediction.py   # Prediction endpoints
│   │   │   ├── metrics.py     # Metrics endpoints
│   │   │   ├── alerts.py      # Alert management
│   │   │   ├── llm_monitoring.py # LLM monitoring
│   │   │   ├── ingest.py       # SDK prediction ingestion
│   │   │   └── ab_testing.py   # A/B testing
│   │   ├── db/
│   │   │   ├── models.py      # SQLAlchemy models
│   │   │   ├── database.py    # Database connection
│   │   │   └── cache.py       # Redis caching
│   │   └── logs/              # Application logs
│   ├── alembic/               # Database migrations
│   │   ├── versions/          # Migration scripts
│   │   └── env.py             # Alembic config
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile             # Container image
│
├── monitoring/                 # Evidently monitoring job
│   ├── evidently_job.py       # Main monitoring logic
│   ├── metrics_utils.py       # Prometheus metrics helpers
│   ├── monitor_loop.py        # Monitoring loop entry
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile             # Container image
│
├── frontend/                   # Next.js 14 App Shell
│   ├── app/                    # Next.js App Router (v2.1 strategy)
│   │   ├── (app)/              # Modernized application logic
│   │   │   ├── dashboard/      # Tabbed monitoring hub
│   │   │   ├── settings/       # Configuration hub
│   │   │   ├── models/         # Model registry
│   │   │   └── llm/            # Lexicon observability
│   │   ├── design-system/      # UX Primitives showcase
│   │   └── ...
│   ├── components/
│   │   ├── dashboard/          # Modular tab components
│   │   ├── layout/             # Shell components (Sidebar, Activity)
│   │   ├── settings/           # Interactive config widgets
│   │   └── ui/                 # Premium design system primitives
│   ├── lib/                    # API client and hooks
│   └── ...
│
├── sdk/                        # Python SDK package
│   ├── drift_sdk/             # Main package
│   │   ├── __init__.py
│   │   ├── client.py          # DriftClient
│   │   ├── decorators.py      # @monitor decorator
│   │   ├── utils.py           # Feature serialization
│   │   └── integrations/      # Framework wrappers
│   │       ├── __init__.py
│   │       ├── sklearn.py
│   │       ├── xgboost.py
│   │       ├── pytorch.py
│   │       └── huggingface.py
│   ├── setup.py
│   └── README.md
│
├── prometheus/                 # Prometheus configuration
│   ├── prometheus.yml         # Scrape configuration
│   └── rules.yml              # Alert rules
│
├── alertmanager/              # Alertmanager configuration
│   └── alertmanager.yml       # Routing & receivers
│
├── grafana/                   # Grafana dashboards
│   ├── dashboards/
│   │   └── ai-model-monitoring.json
│   └── provisioning/
│       ├── dashboards/
│       └── datasources/
│
├── nginx/                     # Nginx reverse proxy
│   └── nginx.conf            # TLS & routing config
│
├── kubernetes/                # Kubernetes manifests
│   ├── configmap.yaml
│   ├── secrets.yaml
│   ├── namespace.yaml
│   ├── model-api-deployment.yaml
│   ├── monitoring-deployment.yaml
│   ├── frontend-deployment.yaml
│   └── production/
│       ├── hpa.yaml
│       ├── pdb-network.yaml
│       └── values.yaml
│
├── postgres/                  # PostgreSQL initialization
│   └── init/
│       └── 01-init.sql
│
├── data/                      # Sample data
│   ├── reference.csv         # Reference dataset
│   └── predictions.csv        # Prediction logs
│
├── scripts/                   # Utility scripts
│   ├── test_api.py           # API testing
│   ├── generate_sample_data.py
│   ├── backup_restore.sh
│   ├── run_load_test.sh
│   └── slack_alert.py
│
├── tests/                     # Test suite
│   ├── api/
│   │   └── test_api.py
│   ├── monitoring/
│   │   └── test_monitoring.py
│   ├── load/
│   │   ├── locustfile.py
│   │   └── k6-api-test.js
│   └── requirements.txt
│
├── istio/                     # Istio service mesh
│   └── gateway.yaml
│
├── ssl/                       # TLS certificates
│
└── diagrams/                  # Architecture diagrams
    └── architecture.mmd
```

---

## 🧩 Component Details

### Model API - FastAPI Backend

**Location**: [`model_api/`](model_api/)

The Model API is a production-ready FastAPI service that serves ML predictions and exposes Prometheus metrics.

#### Key Files
- [`model_api/app/main.py`](model_api/app/main.py) - Main application with all endpoints
- [`model_api/app/security.py`](model_api/app/security.py) - JWT and API key authentication
- [`model_api/app/db/models.py`](model_api/app/db/models.py) - SQLAlchemy database models
- [`model_api/app/model_registry.py`](model_api/app/model_registry.py) - ML model management

#### Features
- **Iris Model** - Built-in scikit-learn LogisticRegression model
- **Prometheus Metrics** - Request counts, latency histograms, prediction counts
- **Health Checks** - `/health`, `/health/ready` endpoints for orchestration
- **Rate Limiting** - Configurable per-IP or per-API-key limits
- **Database Integration** - PostgreSQL for storing predictions and users
- **Redis Caching** - Optional caching layer for predictions
- **Structured Logging** - JSON logging with request IDs

#### Configuration
```bash
# Environment variables
MODEL_VERSION=1.0.0
REQUIRE_AUTH=false
RATE_LIMIT_ENABLED=true
RATE_LIMIT_REQUESTS=100
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/mlmonitoring
REDIS_URL=redis://redis:6379
```

---

### Monitoring Service - Evidently

**Location**: [`monitoring/`](monitoring/)

The monitoring job uses Evidently AI to compute drift metrics and push them to Prometheus.

### Premium Design System
The v2.2 release introduces a specialized "Wow Factor" design system:
- **Glassmorphism**: High-blur backdrops with subtle borders.
- **Animated Blobs**: Purposefully placed background animations for depth.
- **Noise Texture**: Sophisticated granularity overlay.
- **Recharts Integration**: Beautiful, high-contrast data visualizations.

#### Key Files
- [`monitoring/evidently_job.py`](monitoring/evidently_job.py) - Main monitoring logic
- [`monitoring/metrics_utils.py`](monitoring/metrics_utils.py) - Prometheus metrics helpers

#### Features
- **Data Drift Detection** - Population Stability Index (PSI) based drift
- **Concept Drift** - Target distribution changes
- **Performance Metrics** - Accuracy, precision, recall, F1
- **Data Quality** - Missing values, conflicts
- **Per-Feature Drift** - Individual feature analysis
- **MLflow Integration** - Optional model registry
- **Multiple Alert Channels** - Slack, Email, webhooks

#### Configuration
```bash
MONITOR_LOOP_SECS=300          # Check every 5 minutes
DRIFT_THRESHOLD=0.3            # Alert threshold
ACCURACY_THRESHOLD=0.7         # Minimum accuracy
PROM_PUSHGATEWAY_URL=http://pushgateway:9091
REFERENCE_DATA=/data/reference.csv
PREDICTIONS_LOG=/data/predictions.csv
```

---

### Frontend - Next.js Dashboard

**Location**: [`frontend/`](frontend/)

A modern React dashboard for visualizing model performance and configuring alerts.

#### Key Components
- [`frontend/src/components/MetricCard.tsx`](frontend/src/components/MetricCard.tsx) - Display metrics with thresholds
- [`frontend/src/components/DriftChart.tsx`](frontend/src/components/DriftChart.tsx) - Drift visualization
- [`frontend/src/components/Navbar.tsx`](frontend/src/components/Navbar.tsx) - Navigation
- [`frontend/src/components/ThemeProvider.tsx`](frontend/src/components/ThemeProvider.tsx) - Dark/light mode
- [`frontend/src/components/NotificationCenter.tsx`](frontend/src/components/NotificationCenter.tsx) - Alerts UI
- [`frontend/src/components/TimeRangeSelector.tsx`](frontend/src/components/TimeRangeSelector.tsx) - Time filtering
- [`frontend/src/components/DataExport.tsx`](frontend/src/components/DataExport.tsx) - Export data
- [`frontend/src/components/AlertsConfig.tsx`](frontend/src/components/AlertsConfig.tsx) - Configure alerts
- [`frontend/src/components/MultiModelSelector.tsx`](frontend/src/components/MultiModelSelector.tsx) - Model switching
- [`frontend/src/components/PredictionTester.tsx`](frontend/src/components/PredictionTester.tsx) - Test predictions

#### Tech Stack
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Recharts for visualizations
- Radix UI components
- Framer Motion animations

---

### Database - PostgreSQL

**Location**: [`postgres/`](postgres/)

PostgreSQL database for persistent storage of users, predictions, and API keys.

#### Schema
- `users` - User accounts for authentication
- `api_keys` - Programmatic access keys
- `predictions` - Stored predictions with metadata
- `feedback` - Ground truth labels
- `model_versions` - Model version history

#### Initialization
The database is initialized automatically using [`postgres/init/01-init.sql`](postgres/init/01-init.sql).

---

### Observability Stack

#### Prometheus
**Location**: [`prometheus/`](prometheus/)

- Scrapes metrics from Model API
- Stores time-series data
- Evaluates alerting rules
- [`prometheus/prometheus.yml`](prometheus/prometheus.yml) - Scrape configuration
- [`prometheus/rules.yml`](prometheus/rules.yml) - Alert definitions

#### Alertmanager
**Location**: [`alertmanager/`](alertmanager/)

- Routes alerts to multiple receivers
- Groups and deduplicates alerts
- Supports Slack, Email, PagerDuty
- [`alertmanager/alertmanager.yml`](alertmanager/alertmanager.yml) - Routing rules

#### Grafana
**Location**: [`grafana/`](grafana/)

- Pre-configured dashboards
- Auto-provisioned datasources
- [`grafana/dashboards/ai-model-monitoring.json`](grafana/dashboards/ai-model-monitoring.json)

---

## 📡 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | API root info |
| `/health` | GET | Health check (platform status) |
| `/health/ready` | GET | Readiness probe |
| `/health/live` | GET | Liveness probe |
| `/health/models` | GET | All models health (simple) |
| `/model/info` | GET | Model metadata and version |
| `/model/predict` | POST | Make a prediction |
| `/model/{model_id}/health-score` | GET | Health score (0-100) |
| `/model/{model_id}/health-simple` | GET | Simple health (plain English) |
| `/model/{model_id}/recommendations` | GET | AI recommendations |
| `/model/{model_id}/reference` | POST | Upload reference data |
| `/predict/log` | POST | Log prediction (SDK) |
| `/predict/log/batch` | POST | Log batch predictions (SDK) |
| `/llm/log` | POST | Log LLM request |
| `/llm/{model_id}/metrics` | GET | LLM metrics (cost, latency) |
| `/llm/models` | GET | List LLM models |
| `/onboarding/status` | GET | Onboarding progress |
| `/metrics/plain` | GET | Metrics with plain English labels |
| `/metrics` | GET | Prometheus metrics |
| `/metrics/prediction-distribution` | GET | Distribution comparison |
| `/metrics/feature-attribution` | GET | Feature drift scores |
| `/metrics/unstable-features` | GET | Unstable features |
| `/api/v1/drift/detect` | POST | Trigger drift detection |
| `/api/v1/drift/status/{task_id}` | GET | Drift task status |
| `/api/v1/drift/latest/{model_name}` | GET | Latest drift result |
| `/api/v1/drift/batch` | POST | Batch drift detection |
| `/api/v1/drift/history/{model_name}` | GET | Drift history |
| `/feedback` | POST | Submit ground truth |
| `/auth/login` | POST | User login (JWT) |
| `/auth/register` | POST | User registration |
| `/auth/refresh` | POST | Refresh token |
| `/keys` | GET | List API keys |
| `/keys` | POST | Create API key |
| `/keys/{key_id}` | DELETE | Revoke API key |
| `/predictions` | GET | List predictions |
| `/predictions/{id}` | GET | Get prediction details |

---

## 📊 Metrics Reference

### From Model API (`/metrics`)

| Metric | Type | Description |
|--------|------|-------------|
| `model_requests_total` | Counter | Total prediction requests |
| `model_request_latency_seconds` | Histogram | Request latency |
| `model_prediction_class_count` | Counter | Per-class prediction count |
| `model_request_size_bytes` | Histogram | Request payload size |
| `model_version` | Gauge | Model version indicator |
| `model_cache_hits_total` | Counter | Cache hit count |
| `model_cache_misses_total` | Counter | Cache miss count |

### From Evidently → Pushgateway

| Metric | Type | Description |
|--------|------|-------------|
| `model_data_drift` | Gauge | Overall data drift score (0-1) |
| `model_prediction_drift` | Gauge | Prediction distribution drift |
| `model_accuracy` | Gauge | Rolling accuracy |
| `model_precision` | Gauge | Precision score |
| `model_recall` | Gauge | Recall score |
| `model_f1` | Gauge | F1 score |
| `model_missing_values_ratio` | Gauge | Missing values share |
| `model_feature_drift` | Gauge | Per-feature drift score |

---

## 📋 Alert Rules

| Alert | Expression | Severity | Description |
|-------|------------|----------|-------------|
| HighDataDrift | `model_data_drift > 0.3` | warning | Data drift detected |
| CriticalDataDrift | `model_data_drift > 0.6` | critical | Critical data drift |
| HighPredictionDrift | `model_prediction_drift > 0.3` | warning | Prediction drift |
| LowModelAccuracy | `model_accuracy < 0.7` | critical | Accuracy below threshold |
| DegradedAccuracy | `model_accuracy < 0.85` | warning | Accuracy degraded |
| LowModelPrecision | `model_precision < 0.6` | warning | Precision low |
| LowModelRecall | `model_recall < 0.6` | warning | Recall low |
| LowModelF1 | `model_f1 < 0.6` | warning | F1 score low |
| HighMissingValues | `model_missing_values_ratio > 0.05` | warning | Missing data |
| HighFeatureDrift | `model_feature_drift > 0.5` | warning | Feature drift |
| HighLatencyP50 | `p50 > 0.5s` | warning | High latency |
| HighLatencyP99 | `p99 > 1s` | warning | Very high latency |

---

## ⚙️ Configuration

### Environment Variables

#### Model API
```bash
# Core
MODEL_VERSION=1.0.0
API_VERSION=1.0.0
ENVIRONMENT=development

# Security
SECRET_KEY=your-secret-key
REQUIRE_AUTH=false
API_KEYS=key1,key2

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_WINDOW=minute

# Database
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/mlmonitoring
DB_POOL_SIZE=5

# Redis
REDIS_URL=redis://redis:6379
CACHE_TTL=300

# Logging
LOG_LEVEL=INFO
LOG_FORMAT=json
```

#### Monitoring
```bash
MONITOR_LOOP_SECS=300
DRIFT_THRESHOLD=0.3
ACCURACY_THRESHOLD=0.7
PRECISION_THRESHOLD=0.6
RECALL_THRESHOLD=0.6
F1_THRESHOLD=0.6

# Data
REFERENCE_DATA=/data/reference.csv
PREDICTIONS_LOG=/data/predictions.csv
REPORT_DIR=/reports

# Alerts
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
SMTP_HOST=smtp.example.com
SMTP_PORT=587
```

#### Prometheus
```bash
PROMETHEUS_URL=http://prometheus:9090
PROM_SCRAPE_INTERVAL=15s
```

---

## 🚀 Deployment

### Development

```bash
# Start all services
docker compose up -d --build

# View logs
docker compose logs -f

# Stop services
docker compose down
```

### Production

```bash
# Using production compose
docker compose -f docker-compose.prod.yml up -d

# Build without cache
docker compose -f docker-compose.prod.yml build --no-cache
```

### Kubernetes

```bash
# Apply manifests
kubectl apply -f kubernetes/namespace.yaml
kubectl apply -f kubernetes/configmap.yaml
kubectl apply -f kubernetes/secrets.yaml
kubectl apply -f kubernetes/model-api-deployment.yaml
kubectl apply -f kubernetes/monitoring-deployment.yaml
kubectl apply -f kubernetes/frontend-deployment.yaml
```

#### Kubernetes Components
- **ConfigMap** - Application configuration
- **Secrets** - Sensitive data (TLS, API keys)
- **Deployments** - Model API, Monitoring, Frontend
- **Services** - Cluster IP and LoadBalancer
- **HPA** - Horizontal Pod Autoscaling
- **PodDisruptionBudget** - High availability

---

## 🧪 Testing

### Run Tests

```bash
# Unit tests
pytest tests/

# With coverage
pytest tests/ --cov=model_api --cov=monitoring

# Specific test file
pytest tests/api/test_api.py -v

# Load tests
locust -f tests/load/locustfile.py
# or
k6 run tests/load/k6-api-test.js
```

### Test Types

1. **Unit Tests** - [`tests/api/test_api.py`](tests/api/test_api.py)
   - Request validation
   - Authentication
   - Model predictions

2. **Integration Tests** - [`tests/monitoring/test_monitoring.py`](tests/monitoring/test_monitoring.py)
   - Drift detection
   - Metrics computation

3. **Load Tests**
   - [`tests/load/locustfile.py`](tests/load/locustfile.py) - Python-based
   - [`tests/load/k6-api-test.js`](tests/load/k6-api-test.js) - JavaScript-based

---

## 🔒 Security

### Authentication
- JWT tokens with RS256 algorithm
- API keys with scoped permissions
- Bcrypt password hashing
- Token expiration (default: 30 minutes)

### API Security
- Rate limiting (100 requests/minute default)
- Request size limits
- Input validation with Pydantic
- SQL injection prevention (SQLAlchemy ORM)

### Network Security
- TLS 1.3 termination (nginx)
- CORS configuration
- Security headers (HSTS, X-Frame-Options, etc.)
- Private network communication in Docker

### Secrets Management
- Environment variables for configuration
- Kubernetes Secrets for production
- Vault integration ready
- Never commit secrets to git

---

## 🔧 Troubleshooting

### Common Issues

#### API Returns 503
```bash
# Check if services are running
docker compose ps

# Check logs
docker compose logs model_api
docker compose logs monitoring_job

# Verify health
curl http://localhost:8000/health
```

#### No Metrics in Prometheus
```bash
# Check scrape targets
curl http://localhost:9090/api/v1/targets

# Check Pushgateway
curl http://localhost:9091/metrics
```

#### Alerts Not Firing
```bash
# Verify alert rules loaded
curl http://localhost:9090/api/v1/rules

# Check Alertmanager config
curl http://localhost:9093/api/v1/status
```

#### Frontend Not Loading
```bash
# Check frontend logs
docker compose logs frontend

# Verify environment
docker compose exec frontend env
```

### Debug Mode

```bash
# Enable debug logging
LOG_LEVEL=DEBUG

# Enable SQL echo
DB_ECHO_SQL=true
```

---

## 📄 License

MIT License - see LICENSE file for details.

---

## 🙏 Acknowledgments

- [Evidently AI](https://evidentlyai.com) - Drift detection
- [Prometheus](https://prometheus.io) - Metrics
- [Grafana](https://grafana.com) - Visualization
- [FastAPI](https://fastapi.tiangolo.com) - API framework
- [Next.js](https://nextjs.org) - Frontend framework
