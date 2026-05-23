# Darpan (Drift) Repository

ML observability platform with drift detection, reflection monitoring, and multi-tenant RBAC.

## Key Commands

### Development
```bash
# Start full dev stack (postgres, redis, model_api, frontend, prometheus, grafana)
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d --build

# Run from scripts/
./scripts/dev-start.sh
```

### Backend (model_api)
```bash
# Tests (root level)
pytest

# Lint/format (pre-commit hooks)
pre-commit run --all-files
```

### Frontend
```bash
cd frontend
npm run dev     # Dev server at localhost:3000
npm run build   # Production build
npm run lint    # Lint
```

## Architecture

| Component | Path | Port | Notes |
|-----------|------|------|-------|
| FastAPI backend | `model_api/app/main.py` | 8000 | Entry point, 20+ routers |
| Next.js frontend | `frontend/` | 3000 | Next.js 14, Tailwind v4 |
| PostgreSQL | `postgres/` | 5432 | mlmonitoring DB |
| Redis | - | 6379 | Cache |
| Prometheus | `prometheus/` | 9090 | Metrics |
| Grafana | `grafana/` | 3001 | Dashboards |

## Directory Ownership

- `model_api/` - FastAPI backend with alembic migrations
- `frontend/` - Next.js 14 frontend (Clerk auth, Supabase)
- `monitoring/` - Evidently-based drift detection jobs
- `sdk/` - Python client (`pip install darpan-sdk`)
- `grafana/` - Dashboard JSON configs
- `kubernetes/` - EKS deployment manifests

## Important Conventions

- **Pydantic schemas**: Use camelCase JSON output, snake_case Python (see `.agents/skills/darpan-api-patterns/SKILL.md`)
- **Drift/Reflection**: Distortion = drift, Mirror Limits = thresholds
- **Auth**: X-User-Role header (admin, data_scientist, ml_engineer, ops, viewer)
- **Multi-tenancy**: Phase 3 - workspaces with RBAC, RLS policies in `model_api/db/migrations/`
- **Testing**: Tests in `tests/`, `model_api/tests/`, marked with `@pytest.mark.unit/integration/performance`

## Environment

- Backend: `model_api/.env.dev` for dev, `.env` for production
- Frontend: Uses `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_PROMETHEUS_URL`

## Skills (auto-loaded)

- `.agents/skills/darpan-api-patterns/` - API endpoint patterns
- `.agents/skills/darpan-reflection-patterns/` - Drift detection logic
- `.agents/skills/darpan-brand/` - UI branding (Tailwind, colors)