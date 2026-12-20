# Darpan (Drift) Repository

Self-hosted ML Drift Detection, RAG/LLM Evaluation, Prompt Registry, and MCP Observability Platform.

## Key Commands

```bash
# Start full local stack (postgres, redis, backend, worker, frontend)
docker compose up -d --build

# Fast drift/metrics/RAG math invariant tests (no DB required)
PYTHONPATH=backend python -m unittest backend/tests/test_drift_math.py -v

# Full test suite & linting
make test
make lint
make typecheck
```

## Architecture

| Component | Path | Port | Notes |
|---|---|---|---|
| FastAPI backend | `backend/app/main.py` | 8000 | Unified `/api/v1` router registry |
| Next.js frontend | `frontend/` | 3000 | Next.js 14, TanStack Query, Zustand, Tailwind v4 |
| Celery worker | `worker/` | — | Evidently-based drift & eval background jobs |
| Python SDK | `sdk/darpan_sdk/` | — | Zero-config auto-patch, PII scrubber, RAG evaluators |
| MCP server | `mcp-server/darpan_mcp.py` | — | 7 FastMCP tools for AI agents |
| Infra & monitoring | `infra/` | — | Postgres, Prometheus, Grafana, Tempo, Nginx, K8s, Helm |

## Important Conventions

- **Auth**: Self-hosted JWT (HS256 + bcrypt) for dashboard + scoped API Keys (`X-API-Key`) for SDK/MCP. Zero external SaaS dependencies.
- **Configuration**:
  - Backend: `backend/app/core/config.py` (single `Settings` object, fail-fast in production).
  - Frontend: `frontend/lib/env.ts` (Zod-validated public env vars).
- **Error Handling**:
  - Backend: Standardized `{ error: { code, message, request_id, details }, detail }` envelope via `backend/app/core/error_handlers.py`.
  - Frontend: `frontend/lib/api-client.ts` throws `ApiClientError` and auto-refreshes JWT on 401.
- **State Management**: TanStack Query (`frontend/features/*/hooks.ts`) for server state; Zustand (`frontend/stores/`) for client UI/auth state.
