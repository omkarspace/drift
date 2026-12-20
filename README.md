# Darpan

**Open-source, self-hosted ML Drift Detection, RAG/LLM Evaluation, Prompt Registry, and MCP Observability Platform.**

Darpan unifies statistical ML monitoring (PSI, two-sample KS-test, concept drift, PCA/embedding drift) with LLM/RAG evaluation (faithfulness, hallucination, context precision/recall, versioned prompts) and a native **Model Context Protocol (MCP)** server — with zero external SaaS dependencies.

---

## Architecture

```mermaid
flowchart LR
    App["ML / LLM App + Darpan SDK"] -->|HTTP / Local PII Scrub| API["FastAPI Backend (/api/v1)"]
    Web["Next.js 14 Dashboard"] -->|JWT + TanStack Query| API
    MCP["MCP Server (FastMCP)"] -->|X-API-Key| API
    API --> PG["PostgreSQL 15"]
    API --> Redis["Redis 7 (Cache, Queue, JWT Revocation)"]
    Redis --> Worker["Celery + Evidently Worker"]
    Worker --> PG
```

---

## What's Implemented

| Capability | Details | Source |
|---|---|---|
| **Statistical Drift Engine** | Population Stability Index (PSI), two-sample KS-test, concept drift windows, severity alerts | `backend/app/services/drift.py` |
| **Embedding & Anomaly Drift** | SVD-based PCA projection (with safe zero-variance handling), optional UMAP/t-SNE, MMD/cosine drift, IQR & Z-score anomalies | `backend/app/services/embedding_drift.py` |
| **RAG & LLM Evaluation** | Faithfulness, hallucination, relevance, context precision, context recall (`EvalDataset` & `EvalRun` persisted in PostgreSQL via Alembic `005`) | `backend/app/services/evaluation.py` |
| **Prompt Registry** | Versioned prompt templates and diffs under `/api/v1/prompts` | `backend/app/routers/prompts.py` |
| **Edge PII Scrubbing** | Regex and key-based redaction (emails, SSNs, cards, IPs, tokens) applied locally before telemetry leaves the client | `sdk/darpan_sdk/pii.py` |
| **Self-Hosted Auth** | HS256 JWT + bcrypt authentication, Redis-backed refresh token revocation (with memory fallback), scoped API keys, and workspaces | `backend/app/routers/auth.py` |
| **MCP Server** | 7 FastMCP tools targeting `/api/v1/` with structured error handling for AI agents | `mcp-server/darpan_mcp.py` |
| **Dashboard** | Next.js 14, React 18, TanStack Query, Zustand, Tailwind CSS v4, modern landing page + self-hosted `/login` | `frontend/` |

---

## Quick Start

### Option 1: Zero-Dependency Local Demo (Fastest)

Run edge PII scrubbing, drift detection, alerting, and a RAG evaluation suite immediately with no Docker or API keys:

```bash
python scripts/demo_e2e.py
```

Verified output:

```text
1. Edge PII Scrubbing:
   Raw   : {'user_email': 'alice@example.com', 'ssn': '123-45-6789', 'age': 34, 'monthly_spend': 149.5}
   Clean : {'user_email': '[REDACTED]', 'ssn': '[REDACTED]', 'age': 34, 'monthly_spend': 149.5}

2. Statistical Drift Detection (feature='age'):
   Stable  batch -> PSI=0.0277, KS=0.0400 (stable)
   Drifted batch -> PSI=11.9954, KS=1.0000 (significant)
   Alert [CRITICAL]: Drift detected for model 'churn-v1'. Current drift score: 11.9954 (threshold: 0.2000).

3. RAG Evaluation Suite:
   Suite     : darpan-demo-rag-suite
   Pass Rate : 1/2 (50%)
   Scores    : {'faithfulness': 0.7, 'relevance': 0.4166, 'context_precision': 1.0, 'context_recall': 0.7889}
```

### Option 2: Full Self-Hosted Stack (Docker Compose)

```bash
# 1. Configure environment
cp .env.example .env

# 2. Start PostgreSQL, Redis, FastAPI backend, Celery worker, and Next.js frontend
docker compose up -d --build

# 3. Apply database migrations (includes evaluation persistence migration 005)
docker compose exec backend alembic upgrade head
```

- **Dashboard:** `http://localhost:3000` (sign in / register at `/login`)
- **API & Swagger Docs:** `http://localhost:8000/docs`
- **Optional Prometheus profile:** `docker compose --profile observability up -d`

---

## Python SDK

```bash
pip install -e ./sdk
```

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    api_key="drp_your_api_key",
    model_id="churn-v1",
)

mirror.log_reflection(
    features={"age": 35, "tenure": 24, "contract": "monthly"},
    prediction={"class": "churn", "probability": 0.85},
    actual={"class": "churn"},
)
```

---

## MCP Agent Integration

```bash
export DARPAN_API_URL="http://localhost:8000"
export DARPAN_API_KEY="drp_your_api_key"
npx @modelcontextprotocol/inspector python mcp-server/darpan_mcp.py
```

Available MCP tools:
- `darpan_list_reflectors` — List monitored models
- `darpan_get_fidelity_report` — Fetch latest drift & fidelity report
- `darpan_trigger_reflection` — Run drift analysis
- `darpan_get_reflection_history` — Query historical drift trends
- `darpan_get_model_health` — Inspect model health & latency metrics
- `darpan_get_alerts` — List active alerts
- `darpan_trigger_retraining` — Trigger remediation workflow

---

## Repository Structure

```text
darpan/
├── backend/          # FastAPI API (core/, api/v1/, routers/, services/, schemas/, db/, security/, alembic/)
├── frontend/         # Next.js 14 App Router (app/, features/, components/shared/, stores/, lib/)
├── sdk/              # Installable Python SDK (pyproject.toml, PII scrubber, RAG evaluators)
├── worker/           # Celery background worker + Evidently drift jobs
├── mcp-server/       # FastMCP server exposing 7 AI agent tools
├── infra/            # Consolidated Postgres init, Prometheus, Grafana, Tempo, Nginx, K8s, Helm
├── scripts/          # demo_e2e.py, seed_db.py, CLI, deploy scripts
├── tests/            # Cross-service integration, CI eval gate example & load tests (k6 / Locust)
└── docs/             # ARCHITECTURE.md, QUICKSTART.md, API.md, MCP.md
```

---

## Development & Testing

```bash
# Drift/KS/RAG math invariants & CI eval gate example (no Docker required)
PYTHONPATH=backend python -m unittest backend/tests/test_drift_math.py tests/test_eval_gate_example.py -v

# Frontend checks
cd frontend
npm install
npm run typecheck
npm run lint
npm run build
```

Standard `Makefile` shortcuts are also available: `make dev`, `make test`, `make test-math`, `make lint`, `make typecheck`, `make migrate`, and `make seed`.

---

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Quickstart Guide](docs/QUICKSTART.md)
- [API Overview](docs/API.md)
- [MCP Server Guide](docs/MCP.md)

---

## License

MIT — see [LICENSE](LICENSE).
