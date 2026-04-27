Local Development Runbook
---------------------------------
- Goal: Provide a deterministic, minimal path to run the multi-service drift app locally using Docker Compose, plus a lightweight developer runbook for onboarding new contributors.
- Scope: Non-destructive, read-write steps to bootstrap the stack, scaffold environment variables, and validate a basic end-to-end flow.

Prerequisites
- Docker and Docker Compose installed
- Sufficient system resources (recommended: 4GB RAM, 2 CPUs)
- Basic familiarity with Docker Compose (no Kubernetes required for dev)

1) Start the stack (canonical dev command)
- Run the development stack with the canonical Compose command:
  docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d --build
- This boots the following services in dev mode:
  - Postgres (db alias in dev compose)
  - Redis
  - model_api (FastAPI backend, port 8000)
  - frontend (Next.js UI, port 3000)
  - Prometheus and Grafana (if included in dev env)
- Verification:
  - docker compose ps to verify containers are up
  - curl -sS http://localhost:8000/health to verify the API responds
  - curl -sS http://localhost:3000/ to verify the frontend is reachable (or load http://localhost:3000/docs)

2) Environment variable scaffolding (per-service guidance)
- The development Compose file currently passes key environment variables directly (DATABASE_URL, REDIS_URL, etc.). For local dev, you can:
  - Create per-service env files to centralize values (optional but recommended):
    - model_api/.env.example
    - mcp-server/.env.example
    - monitoring/.env.example
  - Copy each to a real file when you start locally:
    cp model_api/.env.example model_api/.env
    cp mcp-server/.env.example mcp-server/.env
    cp monitoring/.env.example monitoring/.env
  - If you prefer, keep using the Compose inline environment variables as-is; the following section is a suggested per-service pattern if you want to decouple config:
  - Dev startup hint: use the development compose file with per-service env templates. Example: docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d --build, and verify endpoints with scripts/verify-endpoints.sh after startup:

3) Per-service env example contents (placeholders)
- model_api/.env.example
  DATABASE_URL=postgresql://ml_app:ml_app_secure_pass@postgres:5432/mlmonitoring
  REDIS_URL=redis://redis:6379
  ENVIRONMENT=development
  PROMETHEUS_MULTIC_DIR=/tmp
  OTEL_ENABLED=false
  ALLOWED_ORIGINS=http://localhost:3000
  RATE_LIMIT_ENABLED=true
  RATE_LIMIT_REQUESTS=100
- mcp-server/.env.example
  DATABASE_URL=postgresql://ml_app:ml_app_secure_pass@postgres:5432/mlmonitoring
  REDIS_URL=redis://redis:6379
  ENVIRONMENT=development
  ALLOWED_ORIGINS=http://localhost:3000
- monitoring/.env.example
  MONITOR_LOOP_SECS=300
  REFERENCE_DATA=/data/reference.csv
  PREDICTIONS_LOG=/data/predictions.csv

Note: Do not commit real secrets. Use placeholder values in these templates and keep the real values in local env files ignored by git (e.g., add model_api/.env, mcp-server/.env, monitoring/.env to .gitignore).

4) Database migrations (if applicable)
- Identify the DB and migration tooling used by the stack (e.g., Alembic for SQLAlchemy).
- If migrations are present, document a one-time or on-start migration step in the runbook, for example:
  - docker compose run --rm model_api alembic upgrade head
  - Or a dedicated migration script in the backend container.
- Verification: Run a simple API operation that touches the database to confirm the schema exists.

5) Frontend-backend integration baseline
- Ensure a dev API base URL is configured for the frontend (typically NEXT_PUBLIC_API_URL in dev env).
- Confirm backend CORS allows requests from http://localhost:3000 in development.
- Verification: Load UI at http://localhost:3000 and fetch a simple API resource (e.g., health).

6) Lightweight CI baseline (optional)
- If you want CI, add a minimal workflow at .github/workflows/ci.yml that installs dependencies and runs lint/tests for both frontend and backend (see repo conventions for exact commands).

7) Runbook consolidation
- Maintain a short Local Development guide in the repo (for example, in README or docs/LOCAL_DEVELOPMENT.md) with steps above and quick verification checks.

End-to-end verification checklist
- The canonical dev startup command completes without fatal errors.
- The health endpoint responds with HTTP 200.
- The frontend loads at http://localhost:3000 and can fetch data from the backend (health endpoint or basic prediction endpoint).
- You can follow the runbook to onboard a new teammate with minimal friction.

This document is designed to be non-destructive and to guide concrete, incremental improvements. After you review, the next step would be to generate the actual env files from the templates and run the stack to confirm the MVP milestones.
