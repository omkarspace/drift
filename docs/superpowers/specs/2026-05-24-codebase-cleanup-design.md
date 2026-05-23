# Darpan Codebase Cleanup — Design Spec

> **For agentic workers:** This spec feeds into the implementation plan at `../plans/2026-05-24-codebase-cleanup-plan.md`.

**Goal:** Eliminate security risks, dead code, and organizational debt from the Darpan ML platform in a 3-phase sprint.

**Architecture:** Three independent phases executed sequentially — Security & Foundation → Complete or Cut Pending Code → Code Quality & Docs. Each phase produces a working, testable state before the next begins.

**Tech Stack:** FastAPI 0.104+, Next.js 14, Clerk Auth, PostgreSQL, Docker Compose

---

## Phase 1: Security & Foundation Cleanup

### 1.1 Fix CORS Configuration

- **File:** `model_api/app/main.py:72-78`
- **Problem:** `allow_origins=["*"]` paired with `allow_credentials=True` is technically invalid per the CORS spec and a security concern.
- **Solution:** Set `allow_origins` from an environment variable (`CORS_ORIGINS`, comma-separated). Fall back to `["*"]` only when `allow_credentials=False`. In dev mode, accept `["http://localhost:3000"]`.

### 1.2 Consolidate Auth Middleware

- **Files:** `frontend/middleware.ts` (Clerk, 10 lines) vs `frontend/app/middleware.ts` (custom Supabase cookie, 50 lines)
- **Decision:** Keep Clerk as primary auth provider. Remove the custom `app/middleware.ts`. The Clerk root middleware handles all auth.
- **Impact:** Backend `/auth/supabase/me` endpoint becomes unused. Keep in backend marked deprecated (backward compat), remove frontend usage.
- **Note:** The deleted app middleware also set CSP headers and X-Request-Id. Add these to the remaining `frontend/middleware.ts` (Clerk middleware) instead.

### 1.3 Delete Empty/Dead Files

- `monitoring/alerts.py` — 0 lines, delete.

### 1.4 Remove Redundant Auth Pages

- **Keep:** `sign-in/` and `sign-up/` (Clerk-compatible routes)
- **Delete:** `login/`, `signup/`, `forgot-password/`, `reset-password/` (custom auth pages)
- **Impact:** Update any navigation links pointing to old routes. Update middleware public-path list.

---

## Phase 2: Complete or Cut Pending Code

### 2.1 WebSocket Router — DELETE

- **File:** `model_api/app/routers/websocket.py`
- **Reason:** Both handlers are bare `pass`. WebSocket with Clerk auth adds complexity. REST + polling is sufficient for V1.
- **Action:** Remove the file, remove from `main.py` imports.

### 2.2 Frontend Logs Router — DELETE

- **File:** `model_api/app/routers/frontend_logs.py`
- **Reason:** Both handlers are bare `pass`. Client-side error tracking should use Sentry or similar.
- **Action:** Remove the file, remove from `main.py` imports.

### 2.3 Monitoring Alerts — DELETE (empty file)

- **File:** `monitoring/alerts.py`
- **Reason:** Already 0 lines. The actual alerting lives in `model_api/app/routers/alerts.py`.
- **Action:** Remove the file.

### 2.4 Celery Tasks — DELETE

- **File:** `monitoring/celery_tasks.py`
- **Reason:** HTTP batching in SDK handles async. Celery adds worker + broker infra. Not in any docker-compose.
- **Action:** Remove the file. Note in docs as future option.

### 2.5 Online Reflection Detector — DELETE

- **File:** `monitoring/online_reflection_detector.py`
- **Reason:** Streaming drift detection is overengineering for V1. Batch Evidently job covers drift detection.
- **Action:** Remove the file. Note in docs as future option.

### 2.6 Data Residency Router — IMPLEMENT

- **File:** `model_api/app/routers/data_residency.py`
- **Current:** Static placeholder returning hardcoded `["us-east-1", "us-west-2", "eu-central-1"]`.
- **Action:** Replace with DB-backed config (simple key-value in a `workspace_settings` table or a new `data_residency_configs` table). Each workspace can set its preferred region. Return configured region + compliance note.

---

## Phase 3: Code Quality & Organization

### 3.1 Consolidate Test Files

- **Target:** 6 generated `test_patch_c_*.py` files in `model_api/tests/`
- **Action:** Review each file. Extract any unique test coverage into proper domain test files. Delete the generated files.
- **Files to review:** `test_patch_c_complete_endpoints.py`, `test_patch_c_final_coverage.py`, `test_patch_c_final_rbac_complete.py`, `test_patch_c_final_rbac_complete_coverage.py`, `test_patch_c_final_rbac_health_view.py`, `test_patch_c_rbactest.py`

### 3.2 Fix Router Prefix Consistency

- **File:** `model_api/app/main.py:81-99`
- **Problem:** Some routers use `prefix="/api/v1"` (models, reflection, alerts, health, llm_monitoring), others don't (auth, api_keys, webhooks, notifications, audit_log, etc.).
- **Action:** Add `prefix="/api/v1"` to all routers that lack it. Update frontend API client base URL accordingly (it should already point to `/api/v1`).

### 3.3 Sync README & Docs

- **Files:** `README.md`, `docs/` directory
- **Action:** Remove references to GraphQL, WebSocket, Celery, ClickHouse, Kafka from the feature list. Mark them as "Planned" or remove entirely. Ensure the feature list matches what's actually built.
- **Specifically:** README line 34 (GraphQL), line 35 (WebSocket), plan.md sections 7 (High-Throughput Infrastructure) and section referencing GraphQL.

### 3.4 Branding Rename (Optional — Low Priority)

- **Scope:** Rename "drift" → "distortion" across code, directory names, and docs.
- **Action:** Skip for this sprint unless explicitly requested.

---

## Files Changed Summary

### Modified
| File | Phase | Change |
|------|-------|--------|
| `model_api/app/main.py` | 1.1, 2.1, 2.2, 3.2 | Fix CORS, remove deleted routers, standardize prefixes |
| `frontend/app/middleware.ts` | 1.2 | Delete entire file |
| `frontend/middleware.ts` | 1.2 | Add CSP headers + X-Request-Id from deleted app middleware |
| `model_api/app/routers/data_residency.py` | 2.6 | Replace placeholder with real implementation |
| `README.md` | 3.3 | Remove fake features, update state |
| Navigation/redirect files | 1.4 | Update links from old auth pages to Clerk ones |

### Deleted
| File | Phase | Reason |
|------|-------|--------|
| `monitoring/alerts.py` | 1.3 | Empty file |
| `model_api/app/routers/websocket.py` | 2.1 | Unimplemented |
| `model_api/app/routers/frontend_logs.py` | 2.2 | Unimplemented |
| `monitoring/celery_tasks.py` | 2.4 | Unused |
| `monitoring/online_reflection_detector.py` | 2.5 | Unwired |
| `frontend/app/login/` | 1.4 | Replaced by Clerk |
| `frontend/app/signup/` | 1.4 | Replaced by Clerk |
| `frontend/app/forgot-password/` | 1.4 | Replaced by Clerk |
| `frontend/app/reset-password/` | 1.4 | Replaced by Clerk |
| `model_api/tests/test_patch_c_*.py` | 3.1 | Generated cruft (extract valuable tests first) |

### Created
| File | Phase | Purpose |
|------|-------|--------|
| `model_api/db/migrations/versions/add_data_residency_config.py` | 2.6 | Migration for data_residency_configs table |
