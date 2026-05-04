# Quick Command Reference

## Development

```bash
# Setup
cp .env.example .env
make install

# Start local services (PostgreSQL + Redis)
make DB-up

# Run the development server
make run
```

## Docker

```bash
# Start all services including monitoring stack
make docker-up

# View logs
docker-compose logs -f api

# Stop everything
make docker-down
```

## Testing

```bash
# Run all tests with coverage
make test

# Run specific test file
pytest model_api/tests/test_patch_c_final_rbac_complete.py -v

# Run with verbose output
pytest -vv --capture=no
```

## Database

```bash
# Run migrations
make migrate

# Create new migration
alembic revision --autogenerate -m "description"

# Rollback
alembic downgrade -1
```

## Code Quality

```bash
# Check code style
make lint

# Auto-format code
make format
```

## Kubernetes

```bash
# Deploy to K8s
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -l app=drift-model-api

# View logs
kubectl logs -l app=drift-model-api

# Scale up
kubectl scale deployment drift-model-api --replicas=5
```

## Common Issues

| Issue | Solution |
|-------|-----------|
| Import errors | Run `pip install -r requirements.txt` |
| Redis connection failed | Ensure Redis is running: `make DB-up` |
| Port already in use | Check what's using port 8000: `lsof -i :8000` |
| Tests failing | Check environment variables in `.env` |