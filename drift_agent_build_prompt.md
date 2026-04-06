# Drift Platform — Full Build Prompt for AI Agent

> Copy and give this entire document to your AI agent (Claude Code, Cursor, Copilot, etc).
> It contains context, codebase summary, and 8 ordered build tasks with exact specs.

---

## 1. Project Context

You are working on **Drift** — a self-hosted, open-source ML model monitoring platform.

**Tech stack:**
- Backend: FastAPI (Python 3.11), PostgreSQL 15, Redis 7, Celery
- Frontend: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts
- Monitoring: Evidently AI, Prometheus, Grafana, Alertmanager
- Auth: JWT + API keys + optional Supabase
- Infra: Docker Compose, Kubernetes, Nginx, OpenTelemetry → Grafana Tempo

**Existing codebase structure:**
```
drift/
├── model_api/app/
│   ├── main.py               # FastAPI entry point, router wiring
│   ├── config.py             # Shared config, env vars, mutable state
│   ├── routers/              # prediction.py, metrics.py, alerts.py, ab_testing.py, models.py
│   ├── schemas/              # Pydantic request/response models
│   ├── database.py           # PostgreSQL (psycopg2 + SQLAlchemy)
│   ├── cache.py              # Redis helpers
│   └── security.py          # JWT + API key auth
├── frontend/src/
│   ├── app/                  # Next.js routes: /, /dashboard, /models, /login
│   ├── components/           # alerts/, dashboard/, predictions/, models/, charts/, ui/
│   ├── lib/api.ts            # APIClient singleton
│   └── types/api.ts          # Shared TypeScript interfaces
├── monitoring/
│   ├── evidently_job.py      # Core monitoring loop (runs every 300s)
│   └── drift_detector.py    # Multi-test drift: KS, Chi2, Wasserstein, JS
├── postgres/init/01-init.sql # 10-table schema
└── prometheus/               # Alert rules (24 rules), prometheus.yml
```

**Existing API base URL:** `http://localhost:8000`
**Existing endpoints include:** `/predict`, `/feedback`, `/metrics/*`, `/alerts/*`, `/ab/*`, `/model/*`, `/api/v1/drift/*`

**Current major limitation:** The platform only works with a hardcoded scikit-learn Iris classifier. All improvements below must keep backward compatibility with the existing Iris demo while adding generic multi-model, multi-framework support.

---

## 2. What to Build — 8 Ordered Tasks

Work through these tasks in order. Each task is self-contained. Commit after each one.

---

### TASK 1 — Python SDK (`drift-sdk` pip package)

**Goal:** Any user should be able to log predictions to Drift with 3 lines of Python, regardless of their ML framework.

**Create** `sdk/` directory at repo root with:

```
sdk/
├── drift_sdk/
│   ├── __init__.py
│   ├── client.py        # Main DriftClient class
│   ├── decorators.py    # @drift.monitor() decorator
│   ├── integrations/
│   │   ├── sklearn.py   # Auto-wrap sklearn predict()
│   │   ├── xgboost.py   # Auto-wrap XGBoost predict()
│   │   ├── pytorch.py   # Auto-wrap PyTorch forward()
│   │   └── huggingface.py # Auto-wrap HF pipeline()
│   └── utils.py         # Serialization helpers
├── setup.py
└── README.md
```

**`client.py` — DriftClient spec:**

```python
class DriftClient:
    def __init__(
        self,
        api_url: str,           # e.g. "http://localhost:8000"
        model_id: str,          # identifies this model in Drift
        api_key: str = None,    # optional auth
        async_mode: bool = True # fire-and-forget, never blocks inference
    ): ...

    def log_prediction(
        self,
        features: dict | list | np.ndarray | pd.DataFrame,
        prediction: Any,
        confidence: float = None,
        actual: Any = None,     # ground truth if known at log time
        metadata: dict = None   # any extra context
    ) -> str:                   # returns prediction_id
        """
        Serializes features + prediction, POSTs to /predict/log endpoint.
        In async_mode, uses a background thread queue — never adds latency to caller.
        Batches up to 50 predictions before flushing (or after 5 seconds).
        Falls back to local CSV if API is unreachable.
        """

    def wrap(self, model) -> WrappedModel:
        """
        Returns a proxy object. Calling .predict() on the proxy
        automatically calls self.log_prediction() after each inference.
        Works for sklearn, XGBoost, LightGBM, PyTorch nn.Module.
        """

    def set_reference_data(
        self,
        data: pd.DataFrame,
        target_column: str = None
    ): ...
        """POST /model/{model_id}/reference — sets the baseline dataset"""
```

**Usage the SDK must support:**

```python
# Minimal — 3 lines
from drift_sdk import DriftClient
client = DriftClient(api_url="http://localhost:8000", model_id="my-churn-model")
client.log_prediction(features={"age": 34, "balance": 1200}, prediction=1)

# Framework wrapping
wrapped_model = client.wrap(sklearn_model)
y_pred = wrapped_model.predict(X_test)  # auto-logged

# Decorator style
@client.monitor(model_id="fraud-detector")
def predict(features):
    return model.predict(features)
```

**Backend changes needed** (add to `model_api/`):

Add `POST /predict/log` endpoint in a new router `routers/ingest.py`:
```python
# Accepts predictions from external models (not the built-in Iris model)
# Request body:
{
  "model_id": "my-churn-model",
  "features": {...},           # flexible schema — store as JSONB
  "prediction": any,
  "confidence": float | null,
  "actual": any | null,
  "metadata": {...} | null,
  "client_timestamp": ISO8601
}
# Response: {"prediction_id": "uuid", "received": true}
```

Add `POST /model/{model_id}/reference` to accept a CSV or JSON array as the reference dataset for a given model_id. Store it to `DATA_DIR/{model_id}/reference.csv`.

---

### TASK 2 — Multi-model / framework support in the monitoring loop

**Goal:** The monitoring job must work for ANY model registered via the SDK, not just the Iris CSV.

**Modify `monitoring/evidently_job.py`:**

Replace the hardcoded `reference.csv` + `predictions.csv` logic with a model-registry-aware loop:

```python
def run_monitoring_for_all_models():
    """
    1. Query GET /model/list to get all registered model_ids
    2. For each model_id:
       a. Load reference data from DATA_DIR/{model_id}/reference.csv
       b. Load current predictions from PostgreSQL WHERE model_id = ?
          (fall back to DATA_DIR/{model_id}/predictions.csv)
       c. Run Evidently drift reports (existing logic, unchanged)
       d. Push metrics to Prometheus with label model_id="{model_id}"
       e. Evaluate alert rules scoped to that model_id
    3. Run every MONITOR_LOOP_SECS (default: 300)
    """
```

**Update Prometheus metric labels** — all existing metrics must gain a `model_id` label:

```python
# Before:
model_data_drift = Gauge('model_data_drift', 'Data drift score')

# After:
model_data_drift = GaugeVec('model_data_drift', 'Data drift score', ['model_id'])
model_data_drift.labels(model_id='iris-classifier').set(0.42)
```

**Update the database schema** (`postgres/init/`) — add `model_id VARCHAR(255)` column to the `predictions` table with a default of `'iris-classifier'` for backward compatibility. Add index on `(model_id, created_at)`.

---

### TASK 3 — SHAP explainability layer

**Goal:** Every prediction response should optionally include a feature importance breakdown (SHAP values), and the dashboard should visualize them.

**Backend changes:**

Install `shap` as an optional dependency in `model_api/requirements.txt` (guard all imports with `try/except ImportError`).

Add to `model_api/app/config.py`:
```python
SHAP_ENABLED = os.getenv("SHAP_ENABLED", "true").lower() == "true"
SHAP_MAX_SAMPLES = int(os.getenv("SHAP_MAX_SAMPLES", "100"))  # background dataset size
```

Modify `routers/prediction.py` — extend `POST /predict` response:
```python
# Existing response fields stay unchanged.
# Add optional field:
{
  ...existing fields...,
  "explanation": {
    "shap_values": {
      "sepal_length": 0.12,
      "sepal_width": -0.04,
      "petal_length": 0.38,
      "petal_width": 0.45
    },
    "base_value": 0.33,
    "top_feature": "petal_width"
  } | null   # null if SHAP_ENABLED=false or shap not installed
}
```

**Implementation notes:**
- Use `shap.LinearExplainer` for logistic regression (current Iris model)
- Use `shap.TreeExplainer` for sklearn tree models, XGBoost, LightGBM
- Cache the SHAP explainer object on app startup (not per-request)
- For external models logged via SDK, store SHAP values in the `predictions` JSONB `metadata` column

Add `GET /metrics/feature-importance/{model_id}` endpoint:
```python
# Returns aggregated SHAP values across recent N predictions
# Response:
{
  "model_id": "iris-classifier",
  "window_predictions": 500,
  "feature_importance": [
    {"feature": "petal_width", "mean_abs_shap": 0.45, "rank": 1},
    {"feature": "petal_length", "mean_abs_shap": 0.38, "rank": 2},
    ...
  ],
  "computed_at": "2024-01-15T10:30:00"
}
```

**Frontend changes:**

Create `frontend/src/components/charts/FeatureImportanceChart.tsx`:
- Horizontal bar chart (Recharts) showing SHAP values per feature
- Color: positive SHAP = teal, negative SHAP = coral
- Sortable by importance rank
- Show on the `/dashboard` page in a new "Explainability" section

Create `frontend/src/components/predictions/PredictionExplanation.tsx`:
- Shown when clicking any prediction in the prediction history table
- Waterfall-style visualization of SHAP values for that specific prediction
- Plain-English summary: "This prediction was most influenced by petal_width (high value pushed prediction toward class 1)"

---

### TASK 4 — Actionable fix recommendations engine

**Goal:** When an alert fires or drift is detected, the platform must tell the user *what to do*, not just *what happened*. This is the biggest gap across all competitors.

**Create `model_api/app/recommendations.py`:**

```python
class RecommendationEngine:
    """
    Rule-based engine that maps monitoring events to actionable recommendations.
    Called after every monitoring loop and after every alert is created.
    """

    def get_recommendations(
        self,
        model_id: str,
        drift_result: DriftResult,
        accuracy: float,
        alert: Alert | None
    ) -> list[Recommendation]:
        """
        Returns a prioritized list of Recommendation objects.
        """

class Recommendation:
    priority: Literal["critical", "high", "medium", "low"]
    category: Literal["retrain", "investigate", "data_pipeline", "model_config", "monitor"]
    title: str               # short, plain English, e.g. "Retrain recommended"
    description: str         # 1–2 sentences explaining why
    evidence: dict           # the metric values that triggered this
    action_items: list[str]  # concrete steps, e.g. ["Collect new training data for petal_width", "Retrain with last 30 days data"]
    estimated_impact: str    # e.g. "May restore accuracy by ~4–8%"
    docs_link: str | None    # link to relevant docs
```

**Rule examples to implement** (add more as needed):

| Condition | Recommendation |
|---|---|
| drift_score > 0.5 AND accuracy_drop > 0.1 | Critical: Immediate retraining. Evidence: top drifted features. Action: collect fresh data for those features. |
| drift_score 0.3–0.5 AND accuracy stable | High: Schedule retraining within 1 week. Monitor for acceleration. |
| single feature drift > 0.6, others stable | Investigate data pipeline for that feature. Possible upstream data quality issue. |
| accuracy < threshold, drift low | Concept drift or label shift — new labeling round needed, not retraining on old data. |
| missing_values_ratio spike | Data pipeline alert — upstream schema change or ingestion failure. |
| prediction_distribution entropy drops | Model is becoming overconfident on one class — check for label imbalance in recent data. |
| accuracy recovers after spike | Monitoring note — anomaly was transient, no action needed. |

**Add to all alert API responses:**

Extend `GET /alerts` response to include `recommendations: list[Recommendation]` field.

Add `GET /model/{model_id}/recommendations` endpoint:
```python
# Returns current recommendations for a model regardless of alert status
# Computed from latest monitoring loop results
```

**Frontend changes:**

Create `frontend/src/components/alerts/RecommendationPanel.tsx`:
- Shows alongside every alert in the alert drilldown view
- Priority badge (red/orange/yellow/gray)
- Expandable action items list
- "Mark as done" checkbox per action item (stored in localStorage)

Create `frontend/src/components/dashboard/ModelHealthScore.tsx`:
- Single 0–100 score per model, computed server-side
- Algorithm: start at 100, deduct points for drift severity, accuracy drop, active alerts, recommendation urgency
- Color: 80–100 green, 60–79 yellow, 0–59 red
- Add `GET /model/{model_id}/health-score` endpoint that returns `{score: int, breakdown: dict, trend: "improving"|"stable"|"degrading"}`

---

### TASK 5 — Non-engineer "Health" dashboard view

**Goal:** Build a simplified dashboard view that a product manager or business analyst can understand without knowing what Prometheus or KL divergence means.

**Create `frontend/src/app/health/page.tsx`** (new route `/health`):

This page replaces jargon with plain English. Design spec:

**Header section:**
```
Overall Platform Health: [GOOD / WARNING / CRITICAL]   Last updated: 2 min ago
[3 models monitored]  [0 active alerts]  [99.2% uptime today]
```

**Per-model cards** (one card per registered model):
```
┌─────────────────────────────────────────────────────┐
│  🟢 Iris Classifier              Health score: 94   │
│  "Model is performing normally. No action needed."  │
│                                                     │
│  Accuracy    Drift     Predictions today            │
│    96%        Low          1,247                    │
│                                                     │
│  [View Details]  [See Alerts]  [Run Check Now]      │
└─────────────────────────────────────────────────────┘
```

Rules for plain-English status messages:
- Score 80–100, no alerts → "Model is performing normally. No action needed."
- Score 60–79, drift detected → "Slight data drift detected in [feature]. Monitoring closely."
- Score 40–59, accuracy dropping → "Accuracy has dropped [X]% over [timeframe]. Retraining recommended."
- Score < 40, critical alert → "Critical issue detected. Immediate action required. [See recommendations]."

**Replace all metric labels throughout this page** with plain English equivalents. Map:
- "KL divergence" → "Prediction distribution shift"
- "KS test p-value" → "Data similarity score"
- "model_data_drift" → "Input data drift"
- "FPR/TPR" → "False alarm rate / Detection rate"
- "F1 score" → "Balanced accuracy"

Add a toggle in the main nav: `[Technical View] / [Health View]`. Save preference to localStorage.

---

### TASK 6 — Guided onboarding wizard

**Goal:** First-time users should go from zero to seeing their first live dashboard in under 10 minutes without reading any docs.

**Create `frontend/src/app/onboarding/page.tsx`** (redirect here when no models registered):

**Step 1 — Connect your model:**
```
How do you want to connect?

[pip SDK — Python]  [REST API — any language]  [File upload — CSV]  [Demo mode — Iris]
```

For "pip SDK" selection, show:
```bash
pip install drift-sdk

from drift_sdk import DriftClient
client = DriftClient(
    api_url="http://your-drift-server:8000",
    model_id="my-model",           # ← edit this
    api_key="mlapi_xxxx"           # ← copy from Settings
)
# Wrap your existing model:
model = client.wrap(your_sklearn_model)
# That's it. Predictions are now logged automatically.
```

Include a "Test connection" button that pings `GET /health` and shows ✅ or ❌.

**Step 2 — Upload reference data:**
- Drag-and-drop CSV upload zone
- Auto-detects column types (numeric/categorical) using a `POST /model/{model_id}/reference/analyze` endpoint
- Shows a preview table of detected schema
- User confirms feature columns and (optional) target column

**Step 3 — See your dashboard:**
- Auto-navigate to `/health` with a confetti animation
- Show "Your first monitoring report will be ready in ~5 minutes" if no data yet
- Show live dashboard if demo mode was selected (pre-loads Iris data)

**Backend change needed:**

Add `GET /onboarding/status` endpoint:
```python
# Returns whether the user has completed each onboarding step
{
  "model_registered": bool,
  "reference_data_uploaded": bool,
  "first_prediction_received": bool,
  "first_monitoring_run_complete": bool,
  "onboarding_complete": bool
}
```

---

### TASK 7 — LLM / GenAI monitoring module

**Goal:** Add a parallel monitoring track for LLM-powered features alongside classical ML models.

**Create `model_api/app/routers/llm_monitoring.py`:**

Add `POST /llm/log` endpoint:
```python
# Log an LLM inference event
{
  "model_id": "gpt-4-customer-support",
  "provider": "openai" | "anthropic" | "mistral" | "custom",
  "prompt": str,              # hashed on server if PII_MODE=true
  "response": str,
  "prompt_tokens": int,
  "completion_tokens": int,
  "latency_ms": float,
  "cost_usd": float | null,   # calculated if provider pricing known
  "session_id": str | null,   # for multi-turn conversation tracking
  "metadata": dict | null,

  # Optional quality signals (computed client-side or server-side):
  "user_feedback": "thumbs_up" | "thumbs_down" | null,
  "flagged": bool             # user-reported issue
}
```

Add `GET /llm/{model_id}/metrics` endpoint:
```python
{
  "model_id": "gpt-4-customer-support",
  "window": "24h",
  "total_requests": 4821,
  "total_cost_usd": 12.43,
  "avg_latency_ms": 842,
  "p95_latency_ms": 1840,
  "avg_prompt_tokens": 312,
  "avg_completion_tokens": 156,
  "thumbs_up_rate": 0.87,
  "flagged_rate": 0.02,
  "cost_trend": "increasing",     # compared to prior window
  "latency_trend": "stable",
  "quality_trend": "improving"
}
```

**Prometheus metrics to add:**

```python
llm_requests_total        # Counter, labels: model_id, provider
llm_cost_usd_total        # Counter, labels: model_id, provider
llm_latency_seconds       # Histogram, labels: model_id
llm_thumbs_up_rate        # Gauge, labels: model_id
llm_flagged_rate          # Gauge, labels: model_id
llm_prompt_tokens_total   # Counter, labels: model_id
```

**Database schema — add `llm_logs` table:**
```sql
CREATE TABLE llm_logs (
    id BIGSERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL,
    provider VARCHAR(100),
    prompt_hash VARCHAR(64),        -- SHA256 of prompt
    response_hash VARCHAR(64),
    prompt_tokens INT,
    completion_tokens INT,
    latency_ms FLOAT,
    cost_usd NUMERIC(10, 6),
    session_id VARCHAR(255),
    user_feedback VARCHAR(20),
    flagged BOOLEAN DEFAULT false,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);
-- Add quarterly partitions same as predictions table
CREATE INDEX ON llm_logs (model_id, created_at);
```

**Frontend — add `/llm` route:**

Create `frontend/src/app/llm/page.tsx` with:
- Cost tracker: daily/weekly/monthly spend, per-model breakdown
- Latency histogram (Recharts)
- Quality timeline: thumbs up rate over time
- Top flagged responses table (hashed — not showing raw prompts unless admin)
- Cost projection: "At current rate, estimated monthly cost: $X"

**Add to SDK:**
```python
# Extend DriftClient with LLM logging:
client.log_llm(
    model_id="gpt-4-cs",
    prompt=user_message,
    response=llm_response,
    prompt_tokens=312,
    completion_tokens=156,
    latency_ms=842,
    cost_usd=0.009
)
```

---

### TASK 8 — Dashboard redesign (design system overhaul)

**Goal:** Make Drift the best-looking ML monitoring platform available. Current competitors all have dated UIs. This is a visual identity win.

**Global design changes in `frontend/`:**

**Color system** — update `tailwind.config.ts`:
```js
// Primary brand color: deep purple-blue
// Success: emerald green
// Warning: amber  
// Danger: rose red
// Neutral: cool slate grays
extend: {
  colors: {
    brand: { 50: '#f0f0ff', 500: '#6366f1', 900: '#1e1b4b' },
    // ... full scale
  }
}
```

**Typography** — add Inter or Geist font (already supported by Next.js):
```js
// next.config.js
import { Inter } from 'next/font/google'
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
```

**Dashboard layout changes** (`frontend/src/app/dashboard/page.tsx`):

Replace the current layout with:

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Model selector dropdown  |  Time range picker  |  🔔   │
├──────────────┬──────────────┬──────────────┬────────────────────┤
│  Health 94   │ Accuracy 96% │ Drift: Low   │ Predictions: 1,247 │
│  ↑ +2 today  │ ↓ -0.4%     │ ↔ stable    │ ↑ +12% vs yesterday│
├──────────────┴──────────────┴──────────────┴────────────────────┤
│                                                                 │
│  [Accuracy over time — 30d sparkline with brush selector]       │
│                                                                 │
├─────────────────────────────────┬───────────────────────────────┤
│  Feature Drift (horizontal bars)│  Prediction Distribution      │
│  petal_width    ████░░  0.52    │  [Donut: class 0/1/2 split]   │
│  petal_length   ███░░░  0.45    │                               │
│  sepal_length   █░░░░░  0.12    │  Reference vs Current         │
│  sepal_width    ░░░░░░  0.08    │  [Overlapping area chart]     │
├─────────────────────────────────┴───────────────────────────────┤
│  Recent Alerts                   Recommendations                │
│  [Alert list with severity]      [Action items ranked]          │
└─────────────────────────────────────────────────────────────────┘
```

**Micro-interaction requirements:**
- All metric cards: animated count-up on first load (use `react-countup` or CSS animation)
- Drift bars: animated fill from left on mount
- Alert severity badges: subtle pulse animation for "firing" status
- Health score: circular progress ring, not a plain number

**New components to build:**

`ModelHealthRing.tsx` — SVG circular progress ring with color transitions:
```tsx
// score 0–100, color interpolates red → amber → green
// Shows score number in center, model name below
// Animated on mount
<ModelHealthRing score={94} modelName="Iris Classifier" size={120} />
```

`TimeRangePicker.tsx` — pill selector: [1h] [6h] [24h] [7d] [30d] [Custom]
- Stores selection in URL params (`?range=7d`)
- All chart queries automatically respect this range

`DriftTimeline.tsx` — scrollable timeline showing drift events:
- X axis: time, Y axis: drift score
- Threshold line (configurable)
- Alert markers as vertical dashed lines
- Clickable points that open the alert/recommendation panel

`MetricCard.tsx` — unified card component with:
```tsx
<MetricCard
  label="Accuracy"
  value={0.96}
  format="percent"
  trend={-0.004}           // negative = down
  trendWindow="vs 7d ago"
  sparkline={[...30 days]} // optional mini chart
  onClick={() => navigate('/dashboard?metric=accuracy')}
/>
```

---

## 3. Environment variables to add

Add these to `.env.example` and `CONFIGURATION.md`:

```bash
# SDK / Ingest
INGEST_ENABLED=true
INGEST_BATCH_SIZE=50
INGEST_FLUSH_INTERVAL_SECONDS=5
PII_MODE=false                      # If true, hash all prompt/feature text before storage

# SHAP
SHAP_ENABLED=true
SHAP_MAX_SAMPLES=100

# LLM Monitoring
LLM_MONITORING_ENABLED=true
LLM_COST_PER_1K_TOKENS_GPT4=0.03   # for cost estimation
LLM_COST_PER_1K_TOKENS_CLAUDE=0.015

# Health Score
HEALTH_SCORE_DRIFT_WEIGHT=0.4
HEALTH_SCORE_ACCURACY_WEIGHT=0.4
HEALTH_SCORE_ALERT_WEIGHT=0.2

# Onboarding
ONBOARDING_ENABLED=true
DEMO_MODE=false                     # If true, preload Iris demo data on first startup
```

---

## 4. Database migration

Create `postgres/migrations/002-multi-model.sql`:

```sql
-- Add model_id to predictions (backward compat: default to existing model)
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS model_id VARCHAR(255) DEFAULT 'iris-classifier';
CREATE INDEX IF NOT EXISTS idx_predictions_model_id ON predictions(model_id, created_at);

-- Reference data registry
CREATE TABLE IF NOT EXISTS model_reference_data (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL UNIQUE,
    file_path VARCHAR(1000),
    schema JSONB,                    -- detected column types
    row_count INT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    uploaded_by VARCHAR(255)
);

-- LLM logs
CREATE TABLE IF NOT EXISTS llm_logs (
    id BIGSERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL,
    provider VARCHAR(100),
    prompt_hash VARCHAR(64),
    response_hash VARCHAR(64),
    prompt_tokens INT,
    completion_tokens INT,
    latency_ms FLOAT,
    cost_usd NUMERIC(10, 6),
    session_id VARCHAR(255),
    user_feedback VARCHAR(20),
    flagged BOOLEAN DEFAULT false,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE llm_logs_2024_q1 PARTITION OF llm_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
CREATE TABLE llm_logs_2024_q2 PARTITION OF llm_logs
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');
CREATE TABLE llm_logs_default PARTITION OF llm_logs DEFAULT;
CREATE INDEX ON llm_logs (model_id, created_at);

-- Health scores (cached, recomputed each monitoring loop)
CREATE TABLE IF NOT EXISTS model_health_scores (
    model_id VARCHAR(255) PRIMARY KEY,
    score INT NOT NULL,
    breakdown JSONB,
    trend VARCHAR(20),
    computed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recommendations
CREATE TABLE IF NOT EXISTS recommendations (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL,
    priority VARCHAR(20) NOT NULL,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    evidence JSONB,
    action_items JSONB,
    estimated_impact VARCHAR(200),
    dismissed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX ON recommendations (model_id, priority, created_at);
```

---

## 5. Testing checklist

After building each task, verify with these smoke tests:

```bash
# Task 1 — SDK
pip install -e ./sdk
python -c "
from drift_sdk import DriftClient
client = DriftClient('http://localhost:8000', 'test-model')
pid = client.log_prediction({'x': 1.0, 'y': 2.0}, prediction=1)
print('prediction_id:', pid)
"

# Task 3 — SHAP
curl -X POST http://localhost:8000/predict \
  -H 'Content-Type: application/json' \
  -d '{"sepal_length":5.1,"sepal_width":3.5,"petal_length":1.4,"petal_width":0.2}'
# Should include "explanation" field in response

# Task 4 — Health score
curl http://localhost:8000/model/iris-classifier/health-score
# Should return {score: int, breakdown: {...}, trend: "..."}

# Task 4 — Recommendations
curl http://localhost:8000/model/iris-classifier/recommendations
# Should return list of recommendation objects

# Task 7 — LLM log
curl -X POST http://localhost:8000/llm/log \
  -H 'Content-Type: application/json' \
  -d '{"model_id":"test-llm","provider":"openai","prompt":"hello","response":"hi","prompt_tokens":5,"completion_tokens":3,"latency_ms":450}'

# Frontend health view
open http://localhost:3000/health
# Should show plain-English status cards

# Frontend onboarding
open http://localhost:3000/onboarding
# Should show 3-step wizard
```

---

## 6. Priorities if time is limited

If you can only build some of these, do them in this order:

1. **Task 4 (Recommendations + Health Score)** — biggest competitive differentiator, backend only
2. **Task 1 (SDK)** — removes the biggest adoption barrier
3. **Task 5 (Health view)** — opens a new audience (non-engineers)
4. **Task 6 (Onboarding wizard)** — reduces time-to-value
5. **Task 8 (Dashboard redesign)** — visual polish
6. **Task 3 (SHAP)** — enterprise feature
7. **Task 2 (Multi-model monitoring)** — prerequisite completed by Task 1
8. **Task 7 (LLM monitoring)** — future-proofing

---

## 7. Do not break these things

- The existing `/predict` endpoint with Iris model must keep working exactly as documented
- All 24 existing Prometheus alert rules must remain functional
- The existing JWT + API key auth flow must be preserved
- The existing Docker Compose `docker-compose up -d` must still bring up all services
- All existing `/metrics/*`, `/alerts/*`, `/ab/*`, `/model/*` endpoints must remain backward compatible
- The Grafana dashboards and Alertmanager config must not require manual reconfiguration
