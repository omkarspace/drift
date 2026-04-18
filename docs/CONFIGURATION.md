# Configuration: Mirror Tuning

All configuration is via environment variables. Copy `.env.example` to `.env` and customize.

---

## Model API (`model_api`)

### Application

| Variable | Default | Description |
|----------|---------|-------------|
| `ENVIRONMENT` | `development` | Environment: `development`, `staging`, `production` |
| `DATA_DIR` | `/app/data` | Directory for mirror artifacts and CSV logs |
| `MODEL_PATH` | `<app_dir>/models/iris_model.joblib` | Path to ML model file |

### Authentication

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | Auto-generated | JWT signing key. **Required in production** (64+ chars). |
| `REQUIRE_AUTH` | `false` | Require API key or JWT for all endpoints |
| `API_KEYS` | `""` | Comma-separated API keys (e.g., `key1,key2,key3`) |
| `ADMIN_API_KEYS` | `""` | Comma-separated admin API keys with elevated permissions |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | JWT access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | JWT refresh token lifetime |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `JWT_ISSUER` | `ml-model-api` | JWT issuer claim |
| `JWT_AUDIENCE` | `ml-model-api` | JWT audience claim |
| `API_KEY_PREFIX` | `mlapi_` | Prefix for generated API keys |
| `API_KEY_LENGTH` | `32` | Length of API key random portion |

### Rate Limiting

| Variable | Default | Description |
|----------|---------|-------------|
| `RATE_LIMIT_ENABLED` | `true` | Enable rate limiting |
| `RATE_LIMIT_REQUESTS` | `100` | Max requests per window |
| `RATE_LIMIT_WINDOW` | `minute` | Window: `second`, `minute`, `hour`, `day` |
| `RATE_LIMIT_PER_USER` | `1000` | Per-user rate limit |
| `RATE_LIMIT_PER_API_KEY` | `500` | Per-API-key rate limit |

### Database

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/mlmonitoring` | PostgreSQL connection string |
| `DB_POOL_SIZE` | `5` | SQLAlchemy connection pool size |
| `DB_POOL_MAX_OVERFLOW` | `10` | Max connections beyond pool size |
| `DB_POOL_TIMEOUT` | `30` | Seconds to wait for a connection |
| `DB_POOL_RECYCLE` | `3600` | Recycle connections after N seconds |
| `DB_ECHO_SQL` | `false` | Log SQL queries (debug only) |

### Redis / Cache

| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_URL` | `redis://localhost:6379` | Redis connection URL |
| `REDIS_PASSWORD` | `""` | Redis password (production) |
| `REDIS_DB` | `0` | Redis database number |
| `REDIS_MAX_CONNECTIONS` | `50` | Connection pool size |
| `REDIS_SOCKET_TIMEOUT` | `5` | Socket timeout in seconds |
| `REDIS_SOCKET_CONNECT_TIMEOUT` | `5` | Connection timeout in seconds |
| `CACHE_TTL` | `300` | Default cache TTL in seconds |
| `CACHE_PREDICTION_TTL` | `60` | Prediction cache TTL |
| `CACHE_METRICS_TTL` | `60` | Metrics cache TTL |
| `CACHE_USER_TTL` | `300` | User session cache TTL |

### CORS

| Variable | Default | Description |
|----------|---------|-------------|
| `ALLOWED_ORIGINS` | `*` | Comma-separated allowed origins. **Set to specific domains in production.** |
| `ALLOWED_METHODS` | `GET,POST,PUT,DELETE,OPTIONS` | Comma-separated HTTP methods |
| `ALLOWED_HEADERS` | `Content-Type,Authorization,X-API-Key` | Comma-separated headers |
| `ALLOWED_HOSTS` | `*` | Comma-separated allowed hosts |

### Request Limits

| Variable | Default | Description |
|----------|---------|-------------|
| `MAX_REQUEST_SIZE` | `1048576` | Max request body size in bytes (1MB) |

### Observability

| Variable | Default | Description |
|----------|---------|-------------|
| `SERVICE_NAME` | `ml-model-api` | Service name for tracing |
| `SERVICE_VERSION` | `1.0.0` | Service version |
| `OTEL_ENABLED` | `true` | Enable OpenTelemetry tracing |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://tempo:4317` | Tempo OTLP endpoint |
| `OTEL_EXPORTER_OTLP_INSECURE` | `true` | Use insecure gRPC connection |
| `OTEL_TRACE_SAMPLE_RATE` | `0.1` | Trace sampling rate (0.0-1.0) |
| `OTEL_METRICS_ENABLED` | `true` | Enable OpenTelemetry metrics |
| `JAEGER_ENABLED` | `false` | Enable Jaeger exporter (alternative to Tempo) |
| `JAEGER_AGENT_HOST` | `localhost` | Jaeger agent host |
| `JAEGER_AGENT_PORT` | `6831` | Jaeger agent port |
| `LOG_LEVEL` | `INFO` | Log level: `DEBUG`, `INFO`, `WARNING`, `ERROR` |
| `LOG_FORMAT` | `json` | Log format: `json` or `text` |
| `LOG_INCLUDE_TRACE_ID` | `true` | Include trace ID in log output |
| `LOG_INCLUDE_SPAN_ID` | `true` | Include span ID in log output |

### Vault (Optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `VAULT_ENABLED` | `false` | Enable HashiCorp Vault integration |
| `VAULT_ADDR` | `http://vault:8200` | Vault server address |
| `VAULT_TOKEN` | `""` | Vault authentication token |
| `VAULT_PATH` | `secret/data/ml-monitoring` | Vault secrets path |

### Supabase Auth (Optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `SUPABASE_URL` | `""` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `""` | Supabase service role key (server-side) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `""` | Supabase anon key (client-side) |
| `SUPABASE_JWT_SECRET` | `""` | Supabase JWT secret for verification |

### Celery (Optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `CELERY_BROKER_URL` | `redis://localhost:6379/0` | Celery broker URL |
| `CELERY_RESULT_BACKEND` | `redis://localhost:6379/1` | Celery result backend URL |

---

## Reflection Service (`reflection`)

### Core

| Variable | Default | Description |
|----------|---------|-------------|
| `REFERENCE_DATA` | `/data/reference.csv` | Path to reference (training) dataset |
| `PREDICTIONS_LOG` | `/data/predictions.csv` | Path to predictions CSV log |
| `MODEL_PATH` | `/app/data/model.joblib` | Path to ML model |
| `REPORT_DIR` | `/reports` | Directory for Evidently HTML/JSON reports |
| `METRICS_PORT` | `8001` | Prometheus metrics scrape port |
| `MONITOR_LOOP_SECS` | `300` | Reflection loop interval (seconds) |
| `REFLECTION_THRESHOLD` | `0.3` | Distortion/Drift score threshold for alerts |
| `ACCURACY_THRESHOLD` | `0.7` | Accuracy mirror limit for alerts |
| `PROM_PUSHGATEWAY_URL` | `http://pushgateway:9091` | Prometheus pushgateway URL |

### Alert Channels

| Variable | Default | Description |
|----------|---------|-------------|
| `SLACK_WEBHOOK_URL` | `""` | Slack incoming webhook URL |
| `EMAIL_SMTP_HOST` | `""` | SMTP server host |
| `EMAIL_SMTP_PORT` | `587` | SMTP server port |
| `EMAIL_FROM` | `""` | Sender email address |
| `EMAIL_TO` | `""` | Comma-separated recipient emails |
| `EMAIL_USERNAME` | `""` | SMTP authentication username |
| `EMAIL_PASSWORD` | `""` | SMTP authentication password |
| `PAGERDUTY_KEY` | `""` | PagerDuty integration key |
| `TEAMS_WEBHOOK_URL` | `""` | Microsoft Teams webhook URL |
| `CUSTOM_WEBHOOK_URL` | `""` | Custom webhook URL |

### Auto-Retraining

| Variable | Default | Description |
|----------|---------|-------------|
| `AUTO_RETRAIN_ENABLED` | `false` | Enable automatic model retraining |
| `RETRAIN_ACCURACY_THRESHOLD` | `0.6` | Retrain when accuracy drops below this |
| `RETRAIN_DRIFT_THRESHOLD` | `0.5` | Retrain when drift exceeds this |
| `RETRAIN_COOLDOWN_HOURS` | `24` | Minimum hours between retrains |

### Model Registry

| Variable | Default | Description |
|----------|---------|-------------|
| `MODEL_REGISTRY_TYPE` | `mlflow` | Registry type: `mlflow`, `wandb` |
| `MLFLOW_TRACKING_URI` | `http://localhost:5000` | MLflow tracking server URL |
| `WANDB_API_KEY` | `""` | Weights & Biases API key |
| `WANDB_PROJECT` | `ml-monitoring` | W&B project name |

---

## Frontend (`frontend`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API URL |
| `NEXT_PUBLIC_PROMETHEUS_URL` | `http://localhost:9090` | Prometheus URL (for direct queries) |
| `NEXT_PUBLIC_SUPABASE_URL` | `""` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `""` | Supabase anonymous key |

---

## Interactive Configuration (v2.1+)

Many settings can now be managed directly via the Darpan UI in the **Settings Hub**, persisting across sessions without requiring environment variable updates or service restarts.

### 🔑 Authentication & Access
- **API Keys**: Generate and track SDK/CLI keys from `/settings`. These act as `X-API-Key` headers for model registry and prediction ingestion.
- **Key Prefixing**: Customizable (default `mlapi_`) for organization-wide identification.

### 🔔 Alert Pipelines (Webhooks)
Outbound notifications can be configured in `/settings` with support for:
- **Global Webhooks**: POST payloads to external endpoints on drift detection.
- **Event Filtering**: Toggle alerts for Drift, Performance degradation, and Data Quality issues.
- **Notification Channels**: Switch between Slack, Email, and System alerts.

### 🧪 LLM & Registry Status
- **LLM Monitoring**: Configure model-specific monitoring windows (1h, 24h, 7d) interactively from `/llm`.
- **Fleet Summaries**: Real-time aggregate health calculation for all registered models.

---

## Explainability (Coming Soon)

| Variable | Default | Description |
|----------|---------|-------------|
| `SHAP_ENABLED` | `true` | Enable SHAP explainability |
| `SHAP_MAX_SAMPLES` | `100` | Background dataset size for SHAP |

---

## Docker Compose Overrides

### Development (`docker-compose.yml`)

Services: postgres, redis, model_api, monitoring_job, prometheus, alertmanager, tempo, frontend.

No resource limits. Hot reload enabled.

### Production (`docker-compose.prod.yml`)

Additional services: nginx, pushgateway, grafana.

Production settings:
- Resource limits on all services
- Read-only filesystem for model_api
- Redis with `--requirepass`
- Nginx TLS termination
- Grafana with pre-provisioned dashboards
- Prometheus 15-day retention
