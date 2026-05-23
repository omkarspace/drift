# Deployment Guide

Deploy Darpan to development, staging, and production environments.

## Overview

| Environment | Deployment Method | Purpose |
|-------------|-------------------|---------|
| Development | Docker Compose | Local development |
| Staging | Docker Compose | Integration testing |
| Production | Kubernetes (EKS) | Live deployment |

## Development Deployment

### Prerequisites

- Docker and Docker Compose
- Python 3.11+
- Node.js 18+

### Quick Start

```bash
# Clone repository
git clone https://github.com/anomalyco/darpan.git
cd darpan

# Start development stack
./scripts/dev-start.sh

# Or manually
docker compose -f docker-compose.yml \
  -f development/docker-compose.dev.yml up -d --build
```

### Services

| Service | URL | Description |
|---------|-----|-------------|
| API | http://localhost:8000 | FastAPI backend |
| API Docs | http://localhost:8000/docs | Swagger UI |
| Frontend | http://localhost:3000 | Next.js dashboard |
| PostgreSQL | localhost:5432 | Database |
| Redis | localhost:6379 | Cache |
| Prometheus | http://localhost:9090 | Metrics |
| Grafana | http://localhost:3001 | Dashboards |

### Environment Files

```bash
# Backend
cp model_api/.env.example model_api/.env.dev

# Update settings
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mlmonitoring
REDIS_URL=redis://localhost:6379
```

## Docker Deployment

### Single Container

```bash
# Build
docker build -t darpan/model_api:latest ./model_api

# Run
docker run -d \
  --name darpan-api \
  -p 8000:8000 \
  -e DATABASE_URL=postgresql://host:5432/db \
  -e REDIS_URL=redis://host:6379 \
  darpan/model_api:latest
```

### Docker Compose (Staging)

```yaml
# docker-compose.staging.yml
version: '3.9'
services:
  model_api:
    build: ./model_api
    ports:
      - "8000:8000"
    environment:
      - ENVIRONMENT=staging
    volumes:
      - ./data:/app/data

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://model_api:8000

  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: mlmonitoring

  redis:
    image: redis:7
```

```bash
# Deploy staging
docker compose -f docker-compose.staging.yml up -d
```

## Kubernetes Deployment (Production)

### Prerequisites

- AWS CLI configured
- kubectl installed
- EKS cluster created

### Using Helm

```bash
# Add Helm repository
helm repo add darpan https://charts.darpan.io
helm repo update

# Install chart
helm install darpan darpan/darpan \
  --namespace darpan \
  --set global.image.tag=v1.0.0 \
  --set global.postgresql.enabled=true \
  --set global.redis.enabled=true
```

### Manual Deployment

```bash
# Apply manifests
kubectl apply -f kubernetes/production/
```

### Resources

```yaml
# kubernetes/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: darpan-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: darpan-api
  template:
    spec:
      containers:
      - name: api
        image: darpan/model_api:v1.0.0
        ports:
        - containerPort: 8000
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: darpan-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: darpan-secrets
              key: redis-url
```

### Service

```yaml
# kubernetes/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: darpan-api
spec:
  selector:
    app: darpan-api
  ports:
  - port: 80
    targetPort: 8000
  type: ClusterIP
```

### Ingress

```yaml
# kubernetes/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: darpan-ingress
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - api.darpan-mirror.io
    secretName: darpan-tls
  rules:
  - host: api.darpan-mirror.io
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: darpan-api
            port:
              number: 80
```

## Environment Configuration

### Production Environment Variables

```bash
# Backend
ENVIRONMENT=production
DATABASE_URL=postgresql://user:pass@rds-endpoint:5432/mlmonitoring
REDIS_URL=redis://elasticache-endpoint:6379
ALLOWED_ORIGINS=https://darpan-mirror.io
RATE_LIMIT_ENABLED=true

# Auth
SECRET_KEY=<strong-random-key>
JWT_SECRET=<jwt-secret>

# Monitoring
PROMETHEUS_URL=http://prometheus:9090
GRAFANA_URL=http://grafana:3000
```

### Security

```bash
# Generate secrets
openssl rand -base64 32 > secret.key

# Use HashiCorp Vault
export VAULT_ENABLED=true
export VAULT_ADDR=https://vault.company.com
```

## Health Checks

### API Health

```bash
curl http://localhost:8000/health
```

Response:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "database": "connected",
  "cache": "connected"
}
```

### Kubernetes Probes

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 8000
  initialDelaySeconds: 30
  periodSeconds: 10

readinessProbe:
  httpGet:
    path: /health
    port: 8000
  initialDelaySeconds: 5
  periodSeconds: 5
```

## Monitoring

### Prometheus Scraping

```yaml
# prometheus scrape config
- job_name: darpan
  static_configs:
  - targets: ['darpan-api:8000']
```

### Grafana Dashboards

Import from:
```
grafana/dashboards/ml-observability-dashboard.json
```

## Backup & Recovery

### Database Backup

```bash
# PostgreSQL backup
pg_dump -h $DB_HOST -U postgres mlmonitoring > backup.sql

# Restore
psql -h $DB_HOST -U postgres mlmonitoring < backup.sql
```

### Automated Backups

```yaml
# kubernetes/cronjob-backup.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: darpan-backup
spec:
  schedule: "0 2 * * *"  # Daily at 2am
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: postgres:15
            command: ["/bin/sh", "-c", "pg_dump -h $DB_HOST -U postgres mlmonitoring > /backups/backup.sql"]
          restartPolicy: OnFailure
```

## Scaling

### Horizontal Scaling

```bash
# Scale API
kubectl scale deployment darpan-api --replicas=5
```

### Vertical Scaling

```yaml
resources:
  requests:
    memory: "1Gi"
    cpu: "500m"
  limits:
    memory: "2Gi"
    cpu: "1000m"
```

## Troubleshooting

```bash
# Check logs
kubectl logs -f deployment/darpan-api

# Check pods
kubectl get pods -n darpan

# Restart
kubectl rollout restart deployment/darpan-api

# Check events
kubectl get events --sort-by='.lastTimestamp'
```

## CI/CD Pipeline

See [CI/CD Best Practices](../../.agents/skills/ci-cd-best-practices/SKILL.md) for pipeline configuration.