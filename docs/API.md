# Darpan API Overview

Interactive OpenAPI documentation is served at `http://localhost:8000/docs` (ReDoc at `/redoc`).

## Base URL & Versioning

All endpoints are registered centrally in `backend/app/api/v1/router.py` under `/api/v1/`.

## Authentication

- **Dashboard / User sessions:** `Authorization: Bearer <jwt>` obtained via `POST /api/v1/auth/register` or `POST /api/v1/auth/login` (refreshed via `POST /api/v1/auth/refresh`).
- **SDK / MCP / Automation:** `X-API-Key: drp_...`

## Standard Error Envelope

All errors return a consistent JSON structure with a correlation `request_id`:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Model not found",
    "request_id": "req_a1b2c3d4e5f6",
    "details": {}
  },
  "detail": "Model not found"
}
```

## Key Route Groups

- `/api/v1/auth/*` — Register, login, refresh, profile (`/me`), logout
- `/api/v1/models/*` — Model registration & metadata
- `/api/v1/reflection/*` — Prediction logging & drift reports
- `/api/v1/embeddings/*` — Embedding drift & PCA/UMAP/t-SNE projection
- `/api/v1/anomaly/*` — IQR / Z-score anomaly detection
- `/api/v1/evaluation/*` — RAG & LLM evaluation suites
- `/api/v1/prompts/*` — Versioned prompt registry & diffs
- `/api/v1/alerts/*`, `/api/v1/webhooks/*`, `/api/v1/notifications/*` — Alerting
- `/api/v1/api-keys/*`, `/api/v1/workspaces/*`, `/api/v1/audit/*` — Multi-tenant platform
