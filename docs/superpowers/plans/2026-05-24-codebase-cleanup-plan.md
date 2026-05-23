# Darpan Codebase Cleanup — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate security risks, dead code, and organizational debt from the Darpan ML platform.

**Architecture:** Three sequential phases — Security & Foundation → Complete or Cut Pending Code → Code Quality & Docs. Each phase produces a stable state before the next begins.

**Tech Stack:** FastAPI 0.104+, Next.js 14, Clerk Auth, PostgreSQL, Docker Compose

**Plan directory:** Phase 1 (tasks 1-4), Phase 2 (tasks 5-8), Phase 3 (tasks 9-11)

---

## File Map

### Modified
| File | Task | Change |
|------|------|--------|
| `model_api/app/main.py` | 1, 5, 6 | Fix CORS, remove websocket + frontend_logs routers |
| `frontend/middleware.ts` | 2 | Add CSP headers + X-Request-Id |
| `model_api/app/routers/data_residency.py` | 8 | Replace placeholder with DB-backed config |
| `model_api/app/main.py` | 10 | Standardize all router prefixes to `/api/v1` |
| `README.md` | 11 | Remove fake feature references |

### Deleted
| File | Task | Reason |
|------|------|--------|
| `frontend/app/middleware.ts` | 2 | Superseded by Clerk middleware |
| `monitoring/alerts.py` | 3 | Empty file |
| `frontend/app/login/` (dir) | 4 | Replaced by Clerk sign-in |
| `frontend/app/signup/` (dir) | 4 | Replaced by Clerk sign-up |
| `frontend/app/forgot-password/` (dir) | 4 | Replaced by Clerk flow |
| `frontend/app/reset-password/` (dir) | 4 | Replaced by Clerk flow |
| `model_api/app/routers/websocket.py` | 5 | Both handlers bare `pass` |
| `model_api/app/routers/frontend_logs.py` | 6 | Both handlers bare `pass` |
| `monitoring/celery_tasks.py` | 7 | No Celery infra in deployment |
| `monitoring/online_reflection_detector.py` | 7 | Unwired streaming code |
| `model_api/tests/test_patch_c_*.py` (6 files) | 9 | Generated cruft |

### Created
| File | Task | Purpose |
|------|------|---------|
| `model_api/alembic/versions/003_add_data_residency_config.py` | 8 | Migration for config table |

---

## Phase 1: Security & Foundation Cleanup

### Task 1: Fix CORS Configuration

**Files:**
- Modify: `model_api/app/main.py:72-78`

- [ ] **Step 1: Read current CORS setup**

```python
# From main.py lines 72-78
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

- [ ] **Step 2: Replace with env-var-backed CORS**

Replace lines 72-78 with:

```python
import os

# CORS configuration — read allowed origins from env, fall back to dev defaults
_cors_origins = os.getenv("CORS_ORIGINS", "")
if _cors_origins:
    origins = [o.strip() for o in _cors_origins.split(",")]
else:
    origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

- [ ] **Step 3: Update `.env.example` with CORS_ORIGINS**

Add to `model_api/.env.example` and `.env`:
```
CORS_ORIGINS=http://localhost:3000
```

- [ ] **Step 4: Commit**

```bash
git add model_api/app/main.py model_api/.env.example
git commit -m "fix(security): replace wildcard CORS with env-var-based origins"
```

---

### Task 2: Consolidate Auth Middleware + CSP

**Files:**
- Delete: `frontend/app/middleware.ts`
- Modify: `frontend/middleware.ts`

- [ ] **Step 1: Read the two middleware files to understand overlap**

Current state:
- `frontend/middleware.ts` — Clerk middleware (4 lines of logic)
- `frontend/app/middleware.ts` — Custom SSR auth guard + CSP headers + X-Request-Id

- [ ] **Step 2: Add CSP headers + X-Request-Id to Clerk middleware**

Replace `frontend/middleware.ts` with:

```typescript
import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export default clerkMiddleware()

export function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const id = req.headers.get('x-request-id') || crypto.randomUUID()
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self';"
  )
  res.headers.set('X-Request-Id', id)
  return res
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

Wait — `clerkMiddleware()` returns a handler but we can't easily merge it with a custom middleware function. Better approach: call Clerk's middleware inside a custom handler.

Replace with:

```typescript
import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const clerk = clerkMiddleware()

export default async function middleware(req: NextRequest) {
  const res = await clerk(req)

  const id = req.headers.get('x-request-id') || crypto.randomUUID()
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self';"
  )
  res.headers.set('X-Request-Id', id)

  return res
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

- [ ] **Step 3: Delete `frontend/app/middleware.ts`**

Run:
```bash
Remove-Item -LiteralPath "frontend/app/middleware.ts"
```

- [ ] **Step 4: Verify build compiles**

Run:
```bash
cd frontend
npm run lint
```
Expected: No type/lint errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/middleware.ts frontend/app/middleware.ts
git commit -m "fix(auth): consolidate to Clerk middleware, add CSP headers"
```

---

### Task 3: Delete Empty Monitoring Files

**Files:**
- Delete: `monitoring/alerts.py`

- [ ] **Step 1: Verify the file is truly empty**

Run:
```bash
Get-Content -LiteralPath "monitoring/alerts.py" -Raw
```
Expected: Empty output (0 bytes).

- [ ] **Step 2: Delete the file**

```bash
Remove-Item -LiteralPath "monitoring/alerts.py"
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: remove empty monitoring/alerts.py"
```

---

### Task 4: Remove Redundant Auth Pages

**Files:**
- Delete directories: `frontend/app/login/`, `frontend/app/signup/`, `frontend/app/forgot-password/`, `frontend/app/reset-password/`
- Modify: any navigation/page files that link to old routes

- [ ] **Step 1: Find all references to the old auth routes**

Run:
```bash
Select-String -Pattern "/login|/signup|/forgot-password|/reset-password" -Path "frontend\app\**\*.tsx", "frontend\app\**\*.ts", "frontend\components\**\*.tsx" -CaseSensitive | Select-Object Filename, Line
```

- [ ] **Step 2: Update navigation links**

For each file found, replace `/login` → `/sign-in` and `/signup` → `/sign-up`. Remove `/forgot-password` and `/reset-password` links.

- [ ] **Step 3: Update middleware public paths**

In `frontend/app/middleware.ts` (if it still has public-path logic) remove `forgot-password` and `reset-password`. Note: this file is deleted in Task 2, so this step may be a no-op. Verify.

- [ ] **Step 4: Delete the directories**

```bash
Remove-Item -Recurse -LiteralPath "frontend/app/login"
Remove-Item -Recurse -LiteralPath "frontend/app/signup"
Remove-Item -Recurse -LiteralPath "frontend/app/forgot-password"
Remove-Item -Recurse -LiteralPath "frontend/app/reset-password"
```

- [ ] **Step 5: Delete related onboarding auth pages if they reference old flow**

Check `frontend/app/onboarding/` for references to old auth routes.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "cleanup: remove redundant auth pages, keep Clerk sign-in/sign-up"
```

---

## Phase 2: Complete or Cut Pending Code

### Task 5: Delete WebSocket Router

**Files:**
- Delete: `model_api/app/routers/websocket.py`
- Modify: `model_api/app/main.py`

- [ ] **Step 1: Remove websocket import and router inclusion from main.py**

In `model_api/app/main.py`:
- Remove `websocket` from the router imports block (line ~27)
- Remove `app.include_router(websocket.router)` line (~97)

- [ ] **Step 2: Delete the websocket router file**

```bash
Remove-Item -LiteralPath "model_api/app/routers/websocket.py"
```

- [ ] **Step 3: Quick syntax check**

Run:
```bash
python -c "import ast; ast.parse(open('model_api/app/main.py').read()); print('OK')"
```
Expected: `OK`

- [ ] **Step 4: Commit**

```bash
git add model_api/app/main.py model_api/app/routers/websocket.py
git commit -m "cleanup: remove unimplemented websocket router"
```

---

### Task 6: Delete Frontend Logs Router

**Files:**
- Delete: `model_api/app/routers/frontend_logs.py`
- Modify: `model_api/app/main.py`

- [ ] **Step 1: Remove frontend_logs import and router from main.py**

Same pattern as Task 5 — remove `frontend_logs` from imports and `include_router`.

- [ ] **Step 2: Delete the file**

```bash
Remove-Item -LiteralPath "model_api/app/routers/frontend_logs.py"
```

- [ ] **Step 3: Syntax check**

```bash
python -c "import ast; ast.parse(open('model_api/app/main.py').read()); print('OK')"
```

- [ ] **Step 4: Commit**

```bash
git add model_api/app/main.py model_api/app/routers/frontend_logs.py
git commit -m "cleanup: remove unimplemented frontend_logs router"
```

---

### Task 7: Delete Unused Monitoring Modules

**Files:**
- Delete: `monitoring/celery_tasks.py`
- Delete: `monitoring/online_reflection_detector.py`

- [ ] **Step 1: Check for any imports referencing these files**

Run:
```bash
Select-String -Pattern "celery_tasks|online_reflection_detector" -Path "monitoring\*.py", "model_api\**\*.py"
```
Expected: No matches (or note them for cleanup).

- [ ] **Step 2: Delete the files**

```bash
Remove-Item -LiteralPath "monitoring/celery_tasks.py"
Remove-Item -LiteralPath "monitoring/online_reflection_detector.py"
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "cleanup: remove unwired celery_tasks and online_reflection_detector"
```

---

### Task 8: Implement Data Residency Router

**Files:**
- Modify: `model_api/app/routers/data_residency.py`
- Create: `model_api/db/migrations/versions/XXXX_add_data_residency_config.py`

- [ ] **Step 1: Add ORM model for data residency config**

Add to `model_api/app/models/database.py`:

```python
class DataResidencyConfig(Base):
    __tablename__ = "data_residency_configs"

    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=False, unique=True)
    preferred_region = Column(String(50), nullable=False, default="us-east-1")
    compliance_standard = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
```

- [ ] **Step 2: Create Alembic migration**

Run:
```bash
cd model_api
alembic revision --autogenerate -m "add data_residency_configs table"
```

Or create manually:

```python
"""add data_residency_configs table

Revision ID: XXXX
Revises: <parent_revision>
Create Date: 2026-05-24
"""
from alembic import op
import sqlalchemy as sa

revision = "003"
down_revision = "002"

def upgrade():
    op.create_table(
        "data_residency_configs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("workspace_id", sa.Integer(), nullable=False),
        sa.Column("preferred_region", sa.String(50), nullable=False, server_default="us-east-1"),
        sa.Column("compliance_standard", sa.String(50), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["workspace_id"], ["workspaces.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("workspace_id"),
    )

def downgrade():
    op.drop_table("data_residency_configs")
```

- [ ] **Step 3: Implement the router**

Replace `model_api/app/routers/data_residency.py` with:

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
from datetime import datetime

from app.database import get_db
from app.models.database import DataResidencyConfig
from app.security_rbac import require_roles

router = APIRouter(prefix="/api/v1/data-residency", tags=["DataResidency"])

SUPPORTED_REGIONS = ["us-east-1", "us-west-2", "eu-central-1", "ap-southeast-1"]

class ResidencyConfigOut(BaseModel):
    workspace_id: int
    preferred_region: str
    compliance_standard: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

class ResidencyConfigUpdate(BaseModel):
    preferred_region: str
    compliance_standard: Optional[str] = None

@router.get("/config", response_model=ResidencyConfigOut)
async def get_residency_config(
    workspace_id: int,
    db: Session = Depends(get_db),
    role: str = Depends(require_roles(["admin", "ops"])),
):
    config = db.query(DataResidencyConfig).filter(
        DataResidencyConfig.workspace_id == workspace_id
    ).first()
    if not config:
        raise HTTPException(status_code=404, detail="No residency config found for this workspace")
    return config

@router.put("/config", response_model=ResidencyConfigOut)
async def update_residency_config(
    workspace_id: int,
    body: ResidencyConfigUpdate,
    db: Session = Depends(get_db),
    role: str = Depends(require_roles(["admin"])),
):
    if body.preferred_region not in SUPPORTED_REGIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported region. Supported: {', '.join(SUPPORTED_REGIONS)}"
        )
    config = db.query(DataResidencyConfig).filter(
        DataResidencyConfig.workspace_id == workspace_id
    ).first()
    if config:
        config.preferred_region = body.preferred_region
        config.compliance_standard = body.compliance_standard
    else:
        config = DataResidencyConfig(
            workspace_id=workspace_id,
            preferred_region=body.preferred_region,
            compliance_standard=body.compliance_standard,
        )
        db.add(config)
    db.commit()
    db.refresh(config)
    return config

@router.get("/regions")
async def list_supported_regions():
    return {"regions": SUPPORTED_REGIONS}
```

- [ ] **Step 4: Verify it imports cleanly**

Run:
```bash
cd model_api
python -c "from app.routers.data_residency import router; print('OK')"
```
Expected: `OK`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: implement DB-backed data residency config router"
```

---

## Phase 3: Code Quality & Organization

### Task 9: Consolidate Test Files

**Files:**
- Review (then delete): `model_api/tests/test_patch_c_complete_endpoints.py`
- Review (then delete): `model_api/tests/test_patch_c_final_coverage.py`
- Review (then delete): `model_api/tests/test_patch_c_final_rbac_complete.py`
- Review (then delete): `model_api/tests/test_patch_c_final_rbac_complete_coverage.py`
- Review (then delete): `model_api/tests/test_patch_c_final_rbac_health_view.py`
- Review (then delete): `model_api/tests/test_patch_c_rbactest.py`

- [ ] **Step 1: Scan each patch_c test for unique coverage**

Run for each file:
```bash
Get-Content -LiteralPath "model_api/tests/test_patch_c_final_rbac_complete.py" -TotalCount 30
```
Check: does it test endpoints that other tests don't cover? Look for unique `test_*` function names.

- [ ] **Step 2: Extract any unique tests into proper test files**

If any patch_c test covers an endpoint not tested elsewhere, move its assertions into the appropriate existing test file (e.g., RBAC tests → `test_rbac_endpoints2.py`).

- [ ] **Step 3: Delete all patch_c files**

```bash
Remove-Item -LiteralPath "model_api/tests/test_patch_c_*.py"
```

- [ ] **Step 4: Run remaining tests to verify nothing broke**

```bash
cd model_api
pytest tests/ -x --tb=short -q
```
Expected: All tests pass (or pre-existing failures unrelated to our changes).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "tests: consolidate patch_c generated tests, remove cruft"
```

---

### Task 10: Fix Router Prefix Consistency

**Files:**
- Modify: `model_api/app/main.py`

- [ ] **Step 1: List all routers and their current prefixes**

Current state from `main.py:81-99`:
```python
app.include_router(models.router, prefix="/api/v1")        # has prefix
app.include_router(reflection.router, prefix="/api/v1")     # has prefix
app.include_router(alerts.router, prefix="/api/v1")         # has prefix
app.include_router(auth.router)                              # NO prefix
app.include_router(health.router, prefix="/api/v1")         # has prefix
app.include_router(api_keys.router)                          # NO prefix
app.include_router(webhooks.router)                          # NO prefix
app.include_router(notifications.router)                     # NO prefix
app.include_router(audit_log.router)                         # NO prefix
app.include_router(metrics.router)                           # NO prefix
app.include_router(workspaces.router)                        # NO prefix
app.include_router(export.router)                            # NO prefix
app.include_router(llm_monitoring.router, prefix="/api/v1") # has prefix
app.include_router(what_if_sandbox.router)                   # NO prefix
app.include_router(model_health.router)                      # NO prefix
app.include_router(graphql.router)                           # has prefix (in its own file)
app.include_router(anomaly.router)                           # NO prefix
app.include_router(feature_importance.router)                # NO prefix
```

- [ ] **Step 2: Add `prefix="/api/v1"` to all routers that lack it**

Change each `app.include_router(X.router)` to `app.include_router(X.router, prefix="/api/v1")` for: auth, api_keys, webhooks, notifications, audit_log, metrics, workspaces, export, what_if_sandbox, model_health, anomaly, feature_importance.

Do the same for `data_residency.router` if already added in Task 8.

- [ ] **Step 3: Check for duplicate prefixes in router definitions**

Some routers may define their own `prefix` at the file level (e.g., `router = APIRouter(prefix="/api/v1/graphql")`). These will double-prefix if we also add it in `main.py`. Scan router files for inline `prefix=` and remove it if it matches `/api/v1/...`.

```bash
Select-String -Pattern "prefix=\"/api/v1" -Path "model_api\app\routers\*.py"
```
Expected output: List of routers with inline prefixes. Remove the inline prefix from each, keeping only the `main.py` declaration.

- [ ] **Step 4: Update frontend API client base URL if needed**

Check `frontend/lib/api.ts` or similar:
```bash
Select-String -Pattern "api/v1" -Path "frontend\lib\*.ts", "frontend\app\**\*.ts"
```
If the frontend already uses `/api/v1/...` paths, no change needed.

- [ ] **Step 5: Run backend tests**

```bash
cd model_api
pytest tests/ -x --tb=short -q
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor: standardize all router prefixes to /api/v1"
```

---

### Task 11: Sync README & Docs

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Remove GraphQL from README feature list**

In `README.md`, remove line 34 (`- **GraphQL API** - Alternative query interface`). GraphQL exists but is mock-only, not a real feature to advertise.

- [ ] **Step 2: Remove WebSocket from README feature list**

Remove line 35 (`- **WebSocket** - Real-time updates`). WebSocket router was deleted in Task 5.

- [ ] **Step 3: Update the feature table to remove inflated claims**

Check for references to GraphQL in the comparison table or other sections and remove them.

- [ ] **Step 4: Verify README still renders sensibly**

Run:
```bash
python -c "content = open('README.md').read(); assert '[//]: #' not in content; print(f'{len(content)} chars, looks good')"
```

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: sync README feature list with actual implementation"
```

---

## Self-Review Checklist

After writing, verify against the spec:
1. **Spec coverage:** Every section in the design spec has a corresponding task in this plan.
2. **Placeholder scan:** All steps have concrete code/commands. No "TBD", "TODO", or "implement later".
3. **Type consistency:** Method signatures and file paths are consistent across tasks.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-24-codebase-cleanup-plan.md`. Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
