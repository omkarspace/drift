# Darpan Deployment Guide

## Development

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local frontend dev)
- Python 3.12+ (for local backend dev)

### Start All Services

```bash
# Clone and configure
git clone <repo-url>
cd darpan
cp .env.example .env

# Start (builds on first run, ~5 min)
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f model_api
```

### Service URLs

| Service | URL | Notes |
|---------|-----|-------|
| Frontend | http://localhost:3000 | Darpan App Shell |
| API | http://localhost:8000 | Darpan Gateway |
| Dashboard | http://localhost:3000/dashboard | Reflexive Monitoring Hub |
| **Settings** | http://localhost:3000/settings | Interactive Mirror Config |
| **Design Sys** | http://localhost:3000/design-system | Brand Primitives Showcase |
| Prometheus | http://localhost:9090 | Metrics query UI |
| Grafana | http://localhost:3001 | admin/admin |

### Local Development (Without Docker)

**Backend:**
```bash
cd model_api
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mlmonitoring
export REDIS_URL=redis://localhost:6379
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
export NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

**Monitoring:**
```bash
cd monitoring
pip install -r requirements.txt
export PROM_PUSHGATEWAY_URL=http://localhost:9091
export REFERENCE_DATA=../data/reference.csv
export PREDICTIONS_LOG=../data/predictions.csv
python monitor_loop.py
```

---

## Production

### 1. Environment Setup

```bash
# Copy production template
cp .env.production.template .env

# Generate secrets
python -c "import secrets; print(secrets.token_hex(32))"  # SECRET_KEY
python -c "import secrets; print(secrets.token_hex(32))"  # API_KEYS

# Edit .env with production values
# REQUIRED: SECRET_KEY, DB_PASSWORD, REDIS_PASSWORD, API_KEYS
# RECOMMENDED: ALLOWED_ORIGINS, REQUIRE_AUTH=true
```

### 2. TLS Certificates

Place certificates in `nginx/ssl/`:
```
nginx/ssl/
├── fullchain.pem
└── privkey.pem
```

Update `nginx/nginx.conf` with your domain:
```nginx
server_name yourdomain.com;
ssl_certificate /etc/nginx/ssl/fullchain.pem;
ssl_certificate_key /etc/nginx/ssl/privkey.pem;
```

### 3. Start Production Stack

```bash
docker-compose -f docker-compose.prod.yml up -d
```

This starts 11 services with resource limits, read-only filesystems, and health checks.

### 4. Verify

```bash
# Check all services healthy
docker-compose -f docker-compose.prod.yml ps

# Test API health
curl https://api.yourdomain.com/health

# Test frontend
curl https://yourdomain.com
```

### 5. Initialize Database

The database schema is auto-applied on first PostgreSQL start via `postgres/init/01-init.sql`.

For manual setup:
```bash
docker exec -i ml-postgres psql -U mlmonitoring -d mlmonitoring < postgres/init/01-init.sql
```

---

## Kubernetes

### Deploy

```bash
# Create namespace
kubectl apply -f kubernetes/namespace.yaml

# Apply config
kubectl apply -f kubernetes/configmap.yaml

# Deploy services
kubectl apply -f kubernetes/model-api-deployment.yaml
kubectl apply -f kubernetes/monitoring-deployment.yaml
kubectl apply -f kubernetes/frontend-deployment.yaml
kubectl apply -f kubernetes/celery-deployment.yaml

# Apply policies
kubectl apply -f kubernetes/pdb.yaml
kubectl apply -f kubernetes/rollout.yaml
```

### With Helm (Production)

```bash
helm upgrade --install darpan ./helm \
  -f kubernetes/production/values.yaml \
  --namespace ml-monitoring \
  --create-namespace
```

### Vault Setup

```bash
# Apply Vault policy
vault policy write ml-monitoring kubernetes/vault-policy.hcl

# Create Vault token for the app
vault token create -policy=ml-monitoring -ttl=8760h
```

---

## Production Checklist

### Security
- [ ] Set `SECRET_KEY` to a unique 64-char hex string
- [ ] Set `REQUIRE_AUTH=true`
- [ ] Set `API_KEYS` with comma-separated keys
- [ ] Set `ALLOWED_ORIGINS` to specific domains (not `*`)
- [ ] Set `ENVIRONMENT=production`
- [ ] Change default PostgreSQL password
- [ ] Change default Redis password
- [ ] Change default Grafana admin password
- [ ] Place TLS certificates in `nginx/ssl/`
- [ ] Review `nginx/nginx.conf` security headers

### Database
- [ ] PostgreSQL is backed up regularly
- [ ] Connection pooling configured (`DB_POOL_SIZE=5`)
- [ ] Partition maintenance scheduled (quarterly)

### Monitoring
- [ ] Prometheus retention set to 15 days
- [ ] Alertmanager configured with Slack webhook
- [ ] **Webhooks**: Validated external endpoints in `/settings`
- [ ] **Onboarding**: Checklist completed for first model deployment
- [ ] Grafana dashboards auto-provisioned
- [ ] Tempo tracing endpoint configured

### Performance
- [ ] Resource limits set in Docker Compose / K8s
- [ ] Nginx gzip compression enabled
- [ ] Redis maxmemory configured (256MB default)
- [ ] Read-only filesystem for model_api container

### Observability
- [ ] `OTEL_ENABLED=true`
- [ ] `OTEL_EXPORTER_OTLP_ENDPOINT` points to Tempo
- [ ] `LOG_FORMAT=json`
- [ ] `LOG_INCLUDE_TRACE_ID=true`

---

## Scaling

### Horizontal Scaling

**Model API** (stateless, scales freely):
```yaml
# Kubernetes
replicas: 3
# Or Docker Compose
deploy:
  replicas: 3
```

**Frontend** (stateless, scales freely):
```yaml
replicas: 2
```

**Monitoring Job** (single instance recommended):
```yaml
replicas: 1  # Avoid duplicate drift computations
```

### Database Scaling
- Add read replicas for query-heavy workloads
- Partition maintenance: drop old quarterly partitions
- Connection pooling: `DB_POOL_SIZE=5`, `DB_POOL_MAX_OVERFLOW=10`

### Redis Scaling
- Single instance sufficient for this workload
- `maxmemory 256mb` with `allkeys-lru` eviction

---

## Troubleshooting

### Service won't start
```bash
# Check logs
docker-compose logs model_api
docker-compose logs frontend

# Check health
curl http://localhost:8000/health
```

### Database connection failed
```bash
# Verify PostgreSQL is running
docker exec ml-postgres pg_isready -U mlmonitoring

# Check connection string
echo $DATABASE_URL
```

### Redis connection failed
```bash
# Verify Redis is running
docker exec ml-redis redis-cli ping
```

### Predictions returning 503
The model may not be loaded. Check:
```bash
curl http://localhost:8000/health
# If model_loaded: false, check model_api logs for training errors
```

### Prometheus not scraping
```bash
# Check targets
curl http://localhost:9090/api/v1/targets

# Check scrape config
cat prometheus/prometheus.yml
```
