# Darpan ML Platform

<div align="center">

![Darpan](https://img.shields.io/badge/Darpan-ML%20Observability-cyan)
![Python](https://img.shields.io/badge/Python-3.10+-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104+-blue)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![License](https://img.shields.io/badge/License-MIT-green)

**Open-source ML observability platform for detecting model drift, monitoring quality, and automating remediation.**

[Documentation](https://docs.darpan.ai) • [API Reference](docs/api-reference.md) • [Discord](https://discord.gg/darpan) • [Website](https://darpan.ai)

</div>

## ✨ Features

### Core
- **Drift Detection** - Population stability, feature-level, concept drift
- **Quality Monitoring** - Accuracy, precision, recall, latency
- **LLM-as-Judge** - Use LLMs to evaluate prediction quality
- **RAG Metrics** - Faithfulness, precision, relevance for RAG pipelines

### Integrations
- **Python SDK** - Zero-config auto-patching (`darpan.init()`)
- **PII Scrubbing** - SOC2-compliant built-in (12 patterns)
- **OpenTelemetry** - Native tracing support
- **MCP Server** - 7 AI agent tools
- **Webhooks** - Real-time alerts with HMAC signing

### Platform
- **REST API** - Full-featured REST endpoints
- **GraphQL API** - Alternative query interface
- **WebSocket** - Real-time updates
- **CLI** - Command-line interface

## 🚀 Quick Start

### 1. Start the Platform

```bash
# Clone and start
git clone https://github.com/darpan-ai/darpan.git
cd darpan
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d

# Or manual
cd model_api && pip install -r requirements.txt
uvicorn app.main:app --reload
cd ../frontend && npm install && npm run dev
```

### 2. Install SDK

```bash
pip install darpan-sdk
```

### 3. Initialize & Log

```python
import darpan
from darpan_sdk import DarpanMirror

# Option A: Zero-config auto-patch
mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    pii_scrubbing=True,
    otel_enabled=True
)

# Option B: Direct client
mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="my-model"
)

# Log a prediction
mirror.log_reflection(
    features={"age": 35, "tenure": 24, "contract": "monthly"},
    prediction={"class": "churn", "probability": 0.85},
    actual={"class": "churn"}  # Optional
)
```

## 📁 Project Structure

```
darpan/
├── model_api/           # FastAPI backend
│   ├── app/
│   │   ├── routers/    # API endpoints (15+ routers)
│   │   ├── services/   # Business logic
│   │   └── models/     # Database models
│   └── tests/
├── sdk/                 # Python SDK
│   └── darpan_sdk/
│       ├── pii.py      # PII scrubbing
│       ├── telemetry.py # OpenTelemetry
│       └── auto_patch.py # Zero-config
├── frontend/            # Next.js 14 frontend
│   ├── app/
│   │   └── (app)/      # Dashboard, Models, Settings, etc.
│   └── components/
├── kubernetes/          # K8s manifests
├── monitoring/          # Evidently jobs
└── docs/               # Documentation
```

## 🔧 Configuration

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mlmonitoring
REDIS_URL=redis://localhost:6379

# Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx

# API
NEXT_PUBLIC_API_URL=http://localhost:8000

# Optional: LLM-as-judge
OPENAI_API_KEY=sk-xxx

# Optional: Tracing
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
```

## 📡 API Endpoints

| Category | Endpoints |
|----------|-----------|
| Models | CRUD + list |
| Reflections | log, batch, query |
| Drift | status, history, components |
| Alerts | create, list, acknowledge |
| Health | system, model, ready, live |
| API Keys | create, rotate, revoke |
| Webhooks | create, test, toggle |
| Audit | query, export |
| Metrics | Prometheus format |

## 🛠️ Development

```bash
# Install dependencies
make install

# Run tests
make test

# Lint
make lint

# Format
make format
```

## 📊 Monitoring

- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3001` (admin/admin)
- **API Docs**: `http://localhost:8000/docs`

## 🐳 Docker

```bash
# Development
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d

# Production
docker compose -f docker-compose.prod.yml up -d
```

## 🤖 AI Agent Integration (MCP)

```bash
# Connect MCP client
npx @modelcontextprotocol/inspector python -m mcp_server.darpan_mcp
```

Tools available:
- `darpan_list_reflectors` - List monitored models
- `darpan_get_fidelity_report` - Get drift report
- `darpan_trigger_reflection` - Trigger new analysis
- `darpan_get_reflection_history` - Historical trends
- `darpan_get_model_health` - Health status + metrics
- `darpan_get_alerts` - Active alerts filtered
- `darpan_trigger_retraining` - Trigger GitHub Actions

## 📈 Comparison

| Feature | Darpan | Evidently AI | Arize |
|---------|--------|--------------|-------|
| PII Scrubbing | ✅ Built-in | ❌ | ❌ |
| Zero-config SDK | ✅ `darpan.init()` | ❌ | ❌ |
| OpenTelemetry | ✅ Native | ❌ | ⚠️ |
| MCP Server | ✅ | ❌ | ❌ |
| Self-Hosted | **Free** | $600/mo | $500/mo |

## 📄 License

MIT - See [LICENSE](LICENSE) for details.

## 🙏 Acknowledgments

- [Evidently AI](https://evidentlyai.com) - Inspiration for drift detection
- [FastAPI](https://fastapi.tiangolo.com) - API framework
- [Next.js](https://nextjs.org) - Frontend framework
- [Strawberry](https://strawberry.rocks) - GraphQL