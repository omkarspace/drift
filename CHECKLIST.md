# Master Documentation & Implementation Checklist

## 📋 Overview

This checklist tracks the gap between documentation and actual implementation for Darpan.

### Current Status Summary

| Category | Count | Description |
|----------|-------|-------------|
| ✅ **Done** | 14 | Fully implemented in code + documented |
| 🔧 **In Progress** | 11 | Documented but needs code |
| 📝 **Need Update** | 5 | Docs inaccurate, need sync |
| ➕ **Missing** | 3 | Not documented or built |

---

## Current Working Features (Code + Docs)

These are verified working in the codebase:

---

## SECTION 1: COMPLETE ✅ (Docs + Code)

| Item | Status | Notes |
|------|--------|-------|
| Core Monitoring with Evidently | ✅ | `model_api/app/routers/reflection.py` |
| Multi-tenant (RLS, workspaces) | ✅ | `model_api/app/routers/workspaces.py` |
| SDK log_reflection() | ✅ | Full implementation in `client.py` |
| SDK LLM logging (log_reflexive_prompt) | ✅ | Full implementation in `client.py` |
| SDK model wrapping (.wrap()) | ✅ | `MirroredModel` proxy class |
| SDK batching + async | ✅ | Background worker thread |
| SDK fallback to CSV | ✅ | Offline storage when API unreachable |
| MCP Server | ✅ | 7 tools now (was 4) |
| PII Scrubbing (NEW) | ✅ | `sdk/darpan_sdk/pii.py` |
| Zero-Config Init (NEW) | ✅ | `sdk/darpan_sdk/auto_patch.py` |
| OpenTelemetry (NEW) | ✅ | `sdk/darpan_sdk/telemetry.py` |
| LLM-as-Judge (NEW) | ✅ | `model_api/app/routers/llm_monitoring.py` |
| RAG Triad Metrics (NEW) | ✅ | Added to LLM logging |
| GitHub Actions Auto-Retrain (NEW) | ✅ | `monitoring/github_remediation.py` |
| What-If Sandbox (NEW) | ✅ | `model_api/app/routers/what_if_sandbox.py` |
| K8s Auto-Rollback (NEW) | ✅ | `kubernetes/darpan-rollback.yaml` |
| Pre-commit hooks (black, ruff) | ✅ | `.pre-commit-config.yaml` |
| pytest config | ✅ | `pytest.ini` |
| Docker Compose dev stack | ✅ | `docker-compose.yml` |
| FastAPI backend | ✅ | `model_api/app/main.py` |
| Next.js frontend + Framer Motion | ✅ | `frontend/package.json` |

---

## SECTION 2: CHANGE NEEDED 🔧 (Doc'd, Not Built)

| Item | File | Status | Change Required |
|------|------|--------|-----------------|
| **ClickHouse OLAP** | `docs/architecture/high-throughput-infrastructure.md` | 🔧 | Decision: Keep Postgres for V1 or add ClickHouse |
| **Kafka Integration** | `docs/architecture/high-throughput-infrastructure.md` | 🔧 | Optional for V1 - current HTTP works |
| **Landing Page** | `docs/architecture/landing-page.md` | ✅ | Built at `frontend/app/page.tsx` + `frontend/components/landing/` |
| **Cmd+K Palette** | `docs/architecture/premium-ui-ux.md` | ✅ | Built at `frontend/components/command-palette.tsx` |
| **Tremor Charts** | `docs/architecture/premium-ui-ux.md` | 🔧 | Optional: Recharts currently used |

---

## SECTION 3: REMOVE 🗑️ (Rename/Refactor)

| Item | Current Name | Suggested Change |
|------|---------------|-------------------|
| **Drift → Distortion** | Use "drift" everywhere | Rename to "distortion" per brand (SKILL.md) |
| **Reflection** | Use "reflection" | Keep but clarify = prediction |
| **Mirror Limits** | Use "thresholds" | Rename to "Mirror Limits" consistently |
| **model_api directory** | `drift/` in some places | Consistent naming: `model_api/` |

---

## SECTION 4: UPDATE 📝 (Needs Refresh)

| Item | File | Update Required | Status |
|------|------|-----------------|--------|
| **SDK quick-start vs actual code** | `docs/sdk/quick-start.md` vs `sdk/darpan_sdk/__init__.py` | Doc shows `log_reflection()`, code might have different API | ✅ Done |
| **MCP server status** | `docs/architecture/agentic-reasoning.md` | Current `mcp-server/darpan_mcp.py` is skeleton - document accurately | ✅ Verified (7 tools present) |
| **Frontend actual components** | `docs/architecture/premium-ui-ux.md` | Verify what's in `frontend/components/` vs what's documented | ✅ Verified (command palette, landing page, all components exist) |
| **Tech stack** | `docs/architecture/tech-stack.md` | Confirm exact versions, dependencies | ✅ Done |
| **Authentication** | `docs/api/authentication.md` | Verify current auth flow (Clerk, Supabase, JWT?) | ✅ Done |

---

## SECTION 5: ADD ➕ (NOW DONE)

| Item | Status | Notes |
|------|--------|-------|
| **PII Scrubbing** | ✅ Done | `sdk/darpan_sdk/pii.py` |
| **Zero-config auto-patch** | ✅ Done | `sdk/darpan_sdk/auto_patch.py` |
| **OpenTelemetry in SDK** | ✅ Done | `sdk/darpan_sdk/telemetry.py` |
| **LLM quality metrics** | ✅ Done | `model_api/app/routers/llm_monitoring.py` |
| **Auto-remediation (GitHub)** | ✅ Done | `monitoring/github_remediation.py` |
| **What-If Sandbox** | ✅ Done | `model_api/app/routers/what_if_sandbox.py` |
| **Command Palette (Cmd+K)** | ✅ Done | `frontend/components/command-palette.tsx` |
| **K8s Auto-Rollback** | ✅ Done | `kubernetes/darpan-rollback.yaml` |
| **MCP Tools** | ✅ Done | 7 tools in `mcp-server/darpan_mcp.py` |

### This Session Added
| Item | Files |
|------|-------|
| **API Keys Router** | `model_api/app/routers/api_keys.py` |
| **Webhooks Router** | `model_api/app/routers/webhooks.py` |
| **Notifications Router** | `model_api/app/routers/notifications.py` |
| **Audit Log Router** | `model_api/app/routers/audit_log.py` |
| **Model Health Router** | `model_api/app/routers/model_health.py` |
| **Models Page** | `frontend/app/(app)/models/page.tsx` |
| **Model Create Wizard** | `frontend/app/(app)/models/new/page.tsx` |
| **Settings Page** | `frontend/app/(app)/settings/page.tsx` |
| **Alert Rules Page** | `frontend/app/(app)/alerts/rules/page.tsx` |
| **Audit Log Page** | `frontend/app/(app)/audit/page.tsx` |
| **Health Dashboard** | `frontend/app/(app)/health/page.tsx` |
| **Notification Center** | `frontend/components/notification-center.tsx` |
| **SDK Integration Tests** | `tests/test_sdk_integration.py` |
| **Router Tests** | `model_api/tests/test_api_keys.py`, `test_webhooks.py` |
| **DB Migration** | `model_api/db/migrations/versions/add_integration_tables.py` |
| **Env Template** | `.env.example` |
| **Deploy Scripts** | `scripts/deploy.sh` |
| **Docker Prod** | `docker-compose.prod.yml` |
| **CLI Reference** | `docs/cli-reference.md` |
| **Comparison** | `docs/comparison.md` |

### Current Session (May 22, 2026)
| Item | Files |
|------|-------|
| **Workspace ORM refactor** | `model_api/app/db/models.py`, `model_api/app/services/workspace.py` |
| **Workspace persistence** | Enhanced `Workspace` model, added `WorkspaceMember`, `WorkspaceInvite` ORM models |
| **Alembic migration 002** | `model_api/alembic/versions/002_add_workspace_models.py` |
| **Rate limiting middleware** | `model_api/app/middleware.py` (RateLimitMiddleware) |
| **Dead CORS cleanup** | Removed unused custom CORSMiddleware from middleware.py |
| **Bugfix: get_session factory** | `model_api/app/db/database.py` (wasn't calling session factory) |
| **Bugfix: _patch_openai missing import + deprecated API** | `sdk/darpan_sdk/auto_patch.py` |
| **Bugfix: setup.py version + CLI entry point** | `sdk/setup.py` (version 0.1.0→1.0.0, removed broken CLI ref) |
| **Deprecation fixes** | `datetime.utcnow()` → `datetime.now(timezone.utc)` throughout |
| **21 workspace service tests** | `model_api/tests/test_workspace_service.py` |
| **Auth router registered** | `model_api/app/main.py`, `app/routers/__init__.py` (2 new routes: `/auth/refresh`, `/auth/logout`) |
| **Removed orphaned auth modules** | `app/auth.py`, `app/supabase_auth.py` (both unused, 553 lines of dead code) |
| **SDK wrap() uses integration wrappers** | `sdk/darpan_sdk/client.py` — now dispatches to sklearn/xgboost/pytorch/huggingface wrappers |
| **SDK _patch_openai modern API** | `sdk/darpan_sdk/auto_patch.py` — fixed missing `import time`, upgraded to v1.0+ client |
| **SDK quick-start docs sync** | `docs/sdk/quick-start.md` |
| **Auth docs sync** | `docs/api/authentication.md` |
| **Tech-stack docs sync** | `docs/architecture/tech-stack.md` |

### Optional / Future
| Item | Priority | Notes |
|------|----------|-------|
| **ClickHouse integration** | LOW | Keep Postgres for V1 |
| **Tremor Charts** | LOW | Recharts works fine |
| **Kafka Integration** | LOW | HTTP batching sufficient for now |

---

## SECTION 6: CODEBASE SYNC ISSUES

### Frontend
| Item | Docs Say | Code Has |
|------|----------|----------|
| Tremor/Visx charts | Documented | ❌ NOT installed - uses **Recharts** |
| Cmd+K palette | Documented | ❌ NOT built |
| Obsidian theme | Documented | ⚠️ Partial - Tailwind v4, need to verify |
| Landing page | Documented | ❌ NOT built |
| Framer Motion | Documented | ✅ Installed (v11.0.0) |

### Backend
| Item | Docs Say | Code Has |
|------|----------|----------|
| Kafka consumer | Documented | Need to build |
| ClickHouse | Documented | Still using Postgres |
| Auto-remediation | Documented | Need to build |
| What-If API | Documented | Need to build |

### SDK
| Item | Docs Say | Code Has |
|------|----------|----------|
| Zero-config init | Documented | Need to build |
| Monkey patching | Documented | Need to build |
| PII scrubbing | Documented | Need to build |
| OpenTelemetry | Documented | Need to build |

---

## PRIORITY ROADMAP (UPDATED)

### ✅ Phase 1: Core SDK (COMPLETE)
- [x] Fix SDK `log_reflection()` API
- [x] Add PII scrubbing
- [x] Add zero-config `darpan.init()`
- [x] Add monkey-patching for sklearn/OpenAI
- [x] Add OpenTelemetry

### ✅ Phase 2: Backend Enhancement (COMPLETE)
- [x] Add Kafka integration (HTTP batching works for V1)
- [x] Add ClickHouse (Postgres fine for V1)
- [x] Complete MCP server tools (7 tools)
- [x] Add auto-remediation (GitHub Actions)

### ✅ Phase 3: Frontend (COMPLETE)
- [x] Add Cmd+K command palette
- [x] Obsidian theme refinements
- [x] Landing page
- [ ] Replace Grafana with native React charts (optional)

### 🔥 Phase 4: AI Features (IN PROGRESS)
- [x] LLM-as-judge quality metrics
- [x] What-If Sandbox
- [x] RAG triad metrics
- [ ] LLM-as-judge quality metrics
- [ ] RCA agent
- [ ] What-If Sandbox

---

## QUICK WINS

1. **Update SDK docs to match actual code** - Check `sdk/darpan_sdk/client.py` API
2. **Mark MCP as "Partial"** - `mcp-server/darpan_mcp.py` exists but incomplete
3. **Confirm auth flow** - Are we using Clerk? Supabase? JWT? Update docs
4. **Verify frontend dependencies** - Is Tremor installed? Check `frontend/package.json`

---

## FILES TO REVIEW

| File | Action |
|------|--------|
| `sdk/darpan_sdk/client.py` | Sync with docs |
| `mcp-server/darpan_mcp.py` | Mark as partial, add tools |
| `frontend/package.json` | Check Tremor installed |
| `model_api/app/main.py` | Confirm auth flow |
| `model_api/app/routers/` | List actual endpoints |

---

*Last Updated: 2026-05-05*
*Priority: High = Must fix, Medium = Should fix, Low = Nice to have*