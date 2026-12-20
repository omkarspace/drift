# Darpan Quickstart

Run the full self-hosted ML & LLM Observability stack locally with **zero external accounts**.

## 1. Environment Setup

```bash
cp .env.example .env
```

## 2. Start Services

```bash
docker compose up -d --build
```

Services started:
- **Dashboard:** `http://localhost:3000` (sign in / register at `/login`)
- **FastAPI Backend:** `http://localhost:8000` (`http://localhost:8000/docs`)
- **PostgreSQL 15:** `localhost:5432`
- **Redis 7:** `localhost:6379`
- **Celery Worker:** background drift & evaluation jobs

Optional observability stack (Prometheus):

```bash
docker compose --profile observability up -d
```

## 3. Seed Sample Data

```bash
python scripts/seed_db.py
```

## 4. Run Unit & Eval Gate Tests

```bash
PYTHONPATH=backend python -m unittest backend/tests/test_drift_math.py -v
PYTHONPATH=backend python -m unittest tests/test_eval_gate_example.py -v
```
