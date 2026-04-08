# Contributing

## Development Setup

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local frontend dev)
- Python 3.11+ (for local backend dev)
- Git

### Quick Start

```bash
# Clone
git clone <repo-url>
cd drift

# Configure
cp .env.example .env

# Start all services
docker-compose up -d

# Verify
curl http://localhost:8000/health
open http://localhost:3000
```

### Local Development (Without Docker)

**Backend:**
```bash
cd model_api
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mlmonitoring
export REDIS_URL=redis://localhost:6379
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
export NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

**Monitoring:**
```bash
cd monitoring
pip install -r requirements.txt
export PROM_PUSHGATEWAY_URL=http://localhost:9091
python monitor_loop.py
```

---

## Project Structure

See [Architecture](ARCHITECTURE.md) for the full structure. Key directories:

| Directory | Purpose |
|-----------|---------|
| `frontend/src/app/` | Next.js routes (pages) |
| `frontend/src/app/health/` | Health view (non-technical) |
| `frontend/src/app/onboarding/` | Onboarding wizard |
| `frontend/src/app/llm/` | LLM monitoring |
| `frontend/src/components/` | React components grouped by domain |
| `frontend/src/components/health/` | Health view components |
| `frontend/src/components/onboarding/` | Onboarding wizard components |
| `frontend/src/components/dashboard/` | Dashboard redesign components |
| `frontend/src/lib/` | API client, auth, utilities |
| `frontend/src/types/` | Shared TypeScript interfaces |
| `frontend/src/fixtures/` | Mock/sample data for development |
| `model_api/app/routers/` | FastAPI route handlers |
| `model_api/app/routers/health_view.py` | Health view endpoints |
| `model_api/app/routers/ingest.py` | SDK prediction ingestion |
| `model_api/app/routers/llm_monitoring.py` | LLM monitoring |
| `model_api/app/schemas/` | Pydantic models (request/response) |
| `model_api/app/recommendations.py` | AI recommendations engine |
| `model_api/app/config.py` | Shared config and mutable state |
| `sdk/` | Python SDK package |
| `monitoring/` | Evidently monitoring service |
| `postgres/init/` | Database schema SQL |
| `prometheus/` | Prometheus config and alert rules |
| `kubernetes/` | Kubernetes deployment manifests |

---

## Code Conventions

### Frontend (TypeScript / React)

- **Components:** PascalCase filenames (`AlertDrillDown.tsx`)
- **Utilities:** camelCase filenames (`use-optimistic.ts`)
- **Types:** Centralized in `src/types/api.ts`, exported from `src/types/index.ts`
- **Constants:** Shared values in `src/lib/constants.ts`
- **Imports:** Use `@/` path alias for `src/`, never relative imports beyond `./`
- **State:** React Context for global state, `useState` for local component state
- **Styling:** Tailwind CSS classes, use `cn()` utility for conditional classes
- **Components directory:** Grouped by domain (`alerts/`, `dashboard/`, `predictions/`, `models/`, `charts/`)
- **Fixtures:** Mock data in `src/fixtures/`, not inline in components

```tsx
// Good
import { DRIFT_THRESHOLDS } from "@/lib/constants"
import { samplePrediction } from "@/fixtures/sample-predictions"

// Bad
const threshold = 0.3  // magic number
const mockData = [{ name: "test" }]  // inline mock
```

### Backend (Python / FastAPI)

- **Files:** snake_case (`alert_rules.py`)
- **Classes:** PascalCase (`AlertRuleResponse`)
- **Functions:** snake_case (`get_db_connection`)
- **Routers:** One file per domain in `app/routers/`
- **Schemas:** One file per domain in `app/schemas/`
- **Config:** All shared config in `app/config.py`
- **Imports:** Use `from app.xxx` absolute imports
- **Logging:** Use `logging.getLogger(__name__)`, not `print()`
- **Type hints:** Required on all function signatures
- **Docstrings:** Required on all public functions

```python
# Good
from app.config import POSTGRES_AVAILABLE
from app.schemas.alerts import AlertResponse

# Bad
from .config import POSTGRES_AVAILABLE  # relative import
print("debug")  # use logger instead
```

### No Comments Rule

Do not add code comments unless explicitly asked. Code should be self-documenting through clear naming.

### Visual & UX Standards (v2.1+)

All new features must adhere to the **Drift Premium Design Language**:
- **Design System Showcase:** Visit `/design-system` in the app to preview available primitives (`MetricCard`, `PremiumCard`, `EmptyState`, etc.).
- **Styling:** Use `oklch` for color definitions to ensure perceptual uniformity.
- **Glassmorphism:** Use the `glass` or `glass-strong` utility classes for container backgrounds.
- **Animations:** Use `animate-fade-in-up` or `animate-scale-in` for entering elements.

---

## API Development

### Adding a New Endpoint

1. **Define schema** in `model_api/app/schemas/<domain>.py`:
   ```python
   class NewResponse(BaseModel):
       id: int
       name: str
   ```

2. **Add route** in `model_api/app/routers/<domain>.py`:
   ```python
   @router.get('/new-endpoint', response_model=List[NewResponse])
   async def get_new():
       return [...]
   ```

3. **Router is auto-registered** in `main.py` via `app.include_router()`.

4. **Add API method** in `frontend/src/lib/api.ts`:
   ```typescript
   async getNew(): Promise<NewResponse[]> {
       return this.request<NewResponse[]>('/new-endpoint');
   }
   ```

5. **Add type** in `frontend/src/types/api.ts` if needed.

### Adding a New Frontend Component

1. Create in appropriate domain directory: `src/components/<domain>/NewComponent.tsx`
2. Export from the file: `export function NewComponent() { ... }`
3. Import in page: `import { NewComponent } from "@/components/<domain>/NewComponent"`

---

## Testing

### Backend Tests

```bash
cd model_api
python -m pytest tests/ -v
```

Test file location: `model_api/tests/api/test_api.py`

### API Smoke Test

```bash
python scripts/manual_api_test.py
```

### Frontend Tests

```bash
cd frontend
npm run test
```

### Linting

```bash
# Frontend
cd frontend
npm run lint

# Backend (if ruff is installed)
cd model_api
ruff check app/
```

---

## Git Workflow

### Branch Naming

| Prefix | Use for |
|--------|---------|
| `feat/` | New features |
| `fix/` | Bug fixes |
| `docs/` | Documentation changes |
| `refactor/` | Code restructuring |
| `chore/` | Dependencies, config |

Examples: `feat/add-alert-webhook`, `fix/memory-leak-in-cache`

### Commit Messages

Use conventional commits:

```
feat: add alert webhook integration
fix: resolve memory leak in Redis cache
docs: update API reference with new endpoints
refactor: split main.py into routers
```

### Pull Requests

1. Create branch from `main`
2. Make changes following code conventions
3. Run lint and tests
4. Create PR with description of changes
5. Address review feedback
6. Squash and merge

---

## Troubleshooting

### Python packages not installing

```bash
# Ensure you're in the virtual environment
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

### PostgreSQL connection refused

```bash
# Start PostgreSQL via Docker
docker-compose up -d postgres
# Wait for it to be healthy
docker-compose ps postgres
```

### Redis connection refused

```bash
# Start Redis via Docker
docker-compose up -d redis
docker exec ml-redis redis-cli ping  # should return PONG
```

### Frontend build fails

```bash
cd frontend
rm -rf node_modules .next
npm install
npm run build
```

### Port already in use

```bash
# Find process using port 8000
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# Kill it or use a different port
uvicorn app.main:app --port 8001
```

---

## Architecture Decisions

### Why FastAPI?
- Async support, automatic OpenAPI docs, Pydantic validation, dependency injection

### Why Next.js App Router?
- Server components, streaming, file-based routing, built-in API routes

### Why PostgreSQL with range partitioning?
- Time-series data grows unbounded. Quarterly partitions allow efficient pruning.

### Why Redis?
- Low-latency cache for prediction results. TTL-based expiry.

### Why Evidently AI?
- Pre-built drift detection reports. Integrates with Prometheus.

### Why separate monitoring job?
- Drift computation is CPU-intensive. Isolating it prevents API latency spikes.
