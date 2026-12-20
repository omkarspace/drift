# Darpan Architecture Guide

## System Overview

Darpan is organized into five cleanly separated runtime components:

| Directory | Responsibility | Stack |
|---|---|---|
| `backend/` | REST API (`/api/v1`), auth, tenancy, drift & eval orchestration | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2 |
| `frontend/` | Observability dashboard | Next.js 14, React 18, TanStack Query, Zustand, Tailwind CSS |
| `worker/` | Asynchronous drift & evaluation jobs | Celery, Redis, Evidently AI |
| `sdk/` | Zero-config instrumentation, PII scrubbing, RAG evaluators | Python 3.10+ |
| `mcp-server/` | AI agent tool interface | FastMCP, httpx |

## Backend Layering (`backend/app/`)

- `core/` — Single source of truth for environment settings (`config.py`), domain exceptions (`exceptions.py`), standardized HTTP error envelopes (`error_handlers.py`), and rate limiting (`rate_limit.py`).
- `api/v1/router.py` — Central router registry mounting all active endpoints under `/api/v1/`.
- `routers/` — Thin HTTP controllers handling request/response validation and auth dependencies.
- `services/` — Pure business logic (PSI, KS-test, concept drift, RAG metrics, prompt registry, evaluation runner), unit-testable without database drivers.
- `db/` — SQLAlchemy 2.0 session management (`database.py`) and ORM models (`models.py`).
- `security/` — Self-hosted JWT (HS256 + bcrypt) and scoped API key management.

## Frontend Layering (`frontend/`)

- `lib/env.ts` — Zod-validated public environment variables.
- `lib/api-client.ts` — Single typed fetch wrapper attaching JWT + workspace headers, automatic 401 refresh, and structured `ApiClientError`.
- `stores/` — Lean Zustand stores for auth session (`auth-store.ts`) and client UI preferences (`ui-store.ts`).
- `features/<domain>/` — Domain-scoped API clients, TanStack Query hooks (`useQuery`/`useMutation`), and types (`models`, `drift`, `evals`, `prompts`, `alerts`, `actions`).
- `components/shared/` — Reusable `ErrorBoundary`, `ErrorState`, `EmptyState`, `MetricCard`, and `PageHeader` primitives.

## Error Envelope Contract

All API errors return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "request_id": "req_a1b2c3d4e5f6",
    "details": {}
  },
  "detail": "Request validation failed"
}
```
