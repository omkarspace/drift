# AI/ML Monitoring SaaS Architecture Review & Hardening Plan

**Review Date:** 2026-03-13  
**Reviewer:** Senior MLOps Engineer & Systems Architect  
**System:** Next.js 14 + FastAPI + Supabase Auth + Kubernetes

---

## Executive Summary

This comprehensive review evaluates your AI/ML Monitoring SaaS across five critical domains. The assessment identifies architectural strengths, critical security gaps, performance bottlenecks, and provides a prioritized 48-hour hardening plan.

---

## 1. DUAL-DATABASE SYNC (Supabase Auth ↔ SQLAlchemy)

### Current State Analysis

**Files Examined:**
- [`model_api/app/supabase_auth.py`](model_api/app/supabase_auth.py) - JWT verification
- [`model_api/app/sync/supabase_sync.py`](model_api/app/sync/supabase_sync.py) - User synchronization
- [`model_api/app/db/models.py`](model_api/app/db/models.py) - SQLAlchemy models

### Risk Assessment: 🟡 YELLOW

| Aspect | Risk Level | Finding |
|--------|------------|---------|
| User ID Sync | 🟡 MEDIUM | Split-brain potential: No atomic transaction guarantee between Supabase Auth and local DB |
| RABAC Implementation | 🔴 HIGH | Only basic user sync exists; role mapping is incomplete |
| Token Validation | 🟡 MEDIUM | JWT verification relies on decode-only approach, not cryptographic validation |

### Key Issues Identified

1. **Split-Brain Scenario Risk**: The `UserSyncManager` in [`supabase_sync.py`](model_api/app/sync/supabase_sync.py:14) has TODO placeholders for actual database operations:
   ```python
   # TODO: Insert into local database
   # Example SQL:
   # INSERT INTO users (id, email, username, is_active, created_at, supabase_id)
   ```

2. **RABAC Gap**: No role mapping from Supabase `app_metadata` to FastAPI permissions. Currently just creates users with `is_admin: False`.

3. **Token Security**: [`supabase_auth.py`](model_api/app/supabase_auth.py:97) decodes but doesn't verify JWT signatures in production mode.

### Recommendations

1. Use Supabase as the **source of truth** - only create local records, never duplicate auth logic
2. Implement role mapping via `app_metadata.rbac_roles` from Supabase JWT
3. Add database trigger or webhook for Supabase user deletion events
4. Use `supabase_jwt_secret` for proper signature verification

---

## 2. INFERENCE & MONITORING PERFORMANCE

### Current State Analysis

**Files Examined:**
- [`monitoring/drift_detector.py`](monitoring/drift_detector.py) - Drift detection logic
- [`model_api/app/model_registry.py`](model_api/app/model_registry.py) - Model loading
- [`model_api/app/db/cache.py`](model_api/app/db/cache.py) - Redis caching

### Risk Assessment: 🟡 YELLOW

| Aspect | Risk Level | Finding |
|--------|------------|---------|
| Blocking Event Loop | 🔴 HIGH | Evidently calculations run synchronously - blocks FastAPI async workers |
| Joblib Serialization | 🟡 MEDIUM | Works for K8s but lacks versioning, lineage tracking |
| Redis Integration | 🟢 LOW | Well-implemented with connection pooling |

### Key Issues Identified

1. **Event Loop Blocking**: The drift detection in [`drift_detector.py`](monitoring/drift_detector.py) performs heavy numpy/pandas computations without background task isolation. No Celery or similar queue system visible.

2. **Joblib Limitations**: [`model_registry.py`](model_api/app/model_registry.py:18) uses plain joblib:
   ```python
   import joblib
   # No model versioning
   # No signature verification
   # No MLflow integration (code exists but not enforced)
   ```

3. **Missing Model Registry**: While MLflow support is in code, it's not enforced - models can still be loaded from local files without validation.

### Recommendations

1. **Immediate**: Wrap Evidently/drift detection in `asyncio.to_thread()` or move to Celery worker
2. **Short-term**: Implement MLflow model registry with signature validation
3. **Medium-term**: Add model warming/preloading to avoid cold-start inference latency

---

## 3. OBSERVABILITY PIPELINE (O11y Stack)

### Current State Analysis

**Files Examined:**
- [`model_api/app/observability.py`](model_api/app/observability.py) - OpenTelemetry setup
- [`prometheus/rules.yml`](prometheus/rules.yml) - Alert rules
- [`grafana/dashboards/ai-model-monitoring.json`](grafana/dashboards/ai-model-monitoring.json) - Dashboards

### Risk Assessment: 🟡 YELLOW

| Aspect | Risk Level | Finding |
|--------|------------|---------|
| Trace Context Propagation | 🟡 MEDIUM | Next.js → FastAPI trace context not verified |
| Metric Cardinality | 🔴 HIGH | Per-model/per-user labels will explode Prometheus storage |
| Sampling Configuration | 🟢 LOW | 100% trace sampling configured (should be lower for prod) |

### Key Issues Identified

1. **Trace Propagation Gap**: No evidence of W3C Trace Context headers being propagated from Next.js frontend to FastAPI. The [`observability.py`](model_api/app/observability.py:31) sets up TraceContextTextMapPropagator but there's no middleware to extract incoming trace context.

2. **Cardinality Explosion Risk**: The [`prometheus/rules.yml`](prometheus/rules.yml) uses labels like `{model_name}`, `{user_id}`:
   ```yaml
   expr: model_data_drift{feature="{feature}"}
   ```
   With 100+ models and users, this creates cardinality explosion.

3. **Over-sampling**: [`observability.py`](model_api/app/observability.py:64):
   ```python
   OTEL_TRACE_SAMPLE_RATE = float(os.environ.get("OTEL_TRACE_SAMPLE_RATE", "1.0"))
   ```
   100% sampling in production will overload Tempo.

### Recommendations

1. Add W3C Trace Context extraction middleware in FastAPI
2. Implement label cardinality limits - use `cadinality_limit()` in Prometheus
3. Reduce trace sampling to 5-10% for production
4. Use metrics aggregation in Redis before Prometheus scrape

---

## 4. DEVOPS & PRODUCTION RELIABILITY

### Current State Analysis

**Files Examined:**
- [`kubernetes/rollout.yaml`](kubernetes/rollout.yaml) - Argo Rollouts config
- [`kubernetes/secrets.yaml`](kubernetes/secrets.yaml) - K8s secrets
- [`kubernetes/vault-policy.hcl`](kubernetes/vault-policy.hcl) - Vault policies

### Risk Assessment: 🔴 RED

| Aspect | Risk Level | Finding |
|--------|------------|---------|
| Vault Integration | 🔴 CRITICAL | secrets.yaml contains plaintext credentials |
| Rollback Automation | 🟡 MEDIUM | Argo Rollouts exists but no accuracy-based rollback trigger |
| Pod Security | 🟢 LOW | Good: readOnlyRootFilesystem, runAsNonRoot configured |

### Critical Security Issues

1. **Plaintext Secrets in Git**: [`kubernetes/secrets.yaml`](kubernetes/secrets.yaml):
   ```yaml
   stringData:
     database-url: "postgresql://postgres:password@postgres:5432/mlmonitoring"
     redis-url: "redis://redis:6379"
     slack-webhook: "https://hooks.slack.com/services/XXX/YYY/ZZZ"
   ```
   This is a **CRITICAL SECURITY VIOLATION** - credentials in version control.

2. **Missing Vault Agent Injector**: While [`vault-policy.hcl`](kubernetes/vault-policy.hcl) exists, there's no evidence of Vault Agent Injector annotations in pod specs.

3. **Incomplete Rollback Logic**: [`rollout.yaml`](kubernetes/rollout.yaml:29) has analysis templates but no accuracy metric check:
   ```yaml
   - analysis:
       templates:
         - templateName: model-api-analysis
   ```
   The analysis only checks generic metrics, not model accuracy.

### Recommendations

1. **IMMEDIATE**: Delete [`kubernetes/secrets.yaml`](kubernetes/secrets.yaml) from git history
2. Enable Vault Agent Injector with pod annotations
3. Add Prometheus-based accuracy query to AnalysisTemplate
4. Implement abort on accuracy degradation >5%

---

## 5. FRONTEND/UX FOR DATA

### Current State Analysis

**Files Examined:**
- [`frontend/src/app/dashboard/page.tsx`](frontend/src/app/dashboard/page.tsx) - Main dashboard
- [`frontend/src/components/DriftChart.tsx`](frontend/src/components/DriftChart.tsx) - Chart component
- [`frontend/src/lib/prometheus.ts`](frontend/src/lib/prometheus.ts) - Prometheus client

### Risk Assessment: 🟡 YELLOW

| Aspect | Risk Level | Finding |
|--------|------------|---------|
| Large Dataset Rendering | 🔴 HIGH | Recharts with 10k+ points freezes UI |
| Server-Side Rendering | 🟢 GOOD | Proper SSR guards in prometheus.ts |
| Data Fetching | 🟡 MEDIUM | Polling every 30s without backpressure |

### Key Issues Identified

1. **UI Freeze with Large Datasets**: [`DriftChart.tsx`](frontend/src/components/DriftChart.tsx:41) fetches 6 hours of data:
   ```typescript
   const sixHoursAgo = now - 6 * 60 * 60
   // ~720 data points at 30s intervals - still renders smoothly
   ```
   However, no virtualization or downsampling for larger ranges.

2. **No Pagination/Windowing**: The dashboard fetches all data at once rather than using time-windowed queries.

3. **Polling Without Cleanup**: [`DriftChart.tsx`](frontend/src/components/DriftChart.tsx:56):
   ```typescript
   const interval = setInterval(fetchData, 30000)
   ```
   Could cause memory leaks if component unmounts during data fetch.

### Recommendations

1. Implement data downsampling for large time ranges (LTTB algorithm)
2. Use React Query or SWR for better caching and deduplication
3. Add virtualization with `react-window` for data tables
4. Implement error boundaries and loading skeletons

---

## 48-HOUR HARDENING PLAN

### PRIORITY 1: CRITICAL (Hours 0-12)

| # | Task | Files to Modify | Estimated Time |
|---|------|-----------------|----------------|
| 1.1 | Delete plaintext secrets from git | `kubernetes/secrets.yaml` | 30 min |
| 1.2 | Implement Vault Agent Injector | `kubernetes/rollout.yaml`, `kubernetes/production/values.yaml` | 2 hours |
| 1.3 | Fix JWT signature verification | `model_api/app/supabase_auth.py` | 1 hour |
| 1.4 | Add trace context propagation middleware | `model_api/app/observability.py` | 2 hours |

### PRIORITY 2: HIGH PRIORITY (Hours 12-24)

| # | Task | Files to Modify | Estimated Time |
|---|------|-----------------|----------------|
| 2.1 | Implement RABAC role mapping | `model_api/app/supabase_auth.py`, `model_api/app/sync/supabase_sync.py` | 3 hours |
| 2.2 | Fix trace sampling (1.0 → 0.1) | `model_api/app/observability.py` | 30 min |
| 2.3 | Add cardinality limits to Prometheus | `prometheus/rules.yml` | 1 hour |
| 2.4 | Implement accuracy-based rollback | `kubernetes/rollout.yaml` | 2 hours |

### PRIORITY 3: MEDIUM PRIORITY (Hours 24-36)

| # | Task | Files to Modify | Estimated Time |
|---|------|-----------------|----------------|
| 3.1 | Move drift detection to background | `monitoring/drift_detector.py`, add Celery | 4 hours |
| 3.2 | Add MLflow model validation | `model_api/app/model_registry.py` | 3 hours |
| 3.3 | Implement data downsampling | `frontend/src/components/DriftChart.tsx` | 2 hours |
| 3.4 | Add React Query for data fetching | `frontend/package.json`, dashboard components | 2 hours |

### PRIORITY 4: LOW PRIORITY (Hours 36-48)

| # | Task | Files to Modify | Estimated Time |
|---|------|-----------------|----------------|
| 4.1 | Add loading skeletons | Dashboard components | 1 hour |
| 4.2 | Implement error boundaries | `frontend/src/components/ErrorBoundary.tsx` | 1 hour |
| 4.3 | Documentation update | README.md | 2 hours |
| 4.4 | Final security audit | All sensitive files | 2 hours |

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph "Frontend Layer"
        Next[Next.js 14 App]
        Recharts[Recharts Visualization]
        PromQL[PromQL Client]
    end
    
    subgraph "Auth Layer"
        SupabaseAuth[Supabase Auth]
        JWT[JWT Tokens]
    end
    
    subgraph "API Layer"
        FastAPI[FastAPI Backend]
        Middleware[Auth Middleware]
        RBAC[RBAC Handler]
    end
    
    subgraph "ML Layer"
        Drift[Drift Detector]
        Models[ML Models]
        Registry[Model Registry]
    end
    
    subgraph "Data Layer"
        Postgres[(PostgreSQL)]
        Redis[(Redis Cache)]
    end
    
    subgraph "Observability"
        OTel[OpenTelemetry]
        Tempo[Tempo]
        Grafana[Grafana]
        Prometheus[Prometheus]
    end
    
    subgraph "Kubernetes"
        Argo[Argo Rollouts]
        Vault[Vault]
    end
    
    Next -->|JWT| SupabaseAuth
    Next -->|HTTP/WS| FastAPI
    SupabaseAuth -->|Sync| Postgres
    FastAPI -->|Trace| OTel
    FastAPI -->|Cache| Redis
    FastAPI -->|Query| Postgres
    FastAPI -->|Inference| Models
    Drift -->|Async| Models
    OTel --> Tempo
    OTel --> Prometheus
    Prometheus --> Grafana
    Argo -->|Deploy| FastAPI
    Vault -->|Secrets| Kubernetes
```

---

## Summary Risk Matrix

| Category | Overall Risk | Key Concern |
|----------|-------------|------------|
| **Dual-Database Sync** | 🟡 YELLOW | RABAC gaps, split-brain potential |
| **Inference Performance** | 🟡 YELLOW | Blocking event loop, Joblib versioning |
| **Observability** | 🟡 YELLOW | Cardinality explosion, trace propagation |
| **DevOps Reliability** | 🔴 RED | Plaintext secrets, incomplete rollback |
| **Frontend/UX** | 🟡 YELLOW | Large dataset rendering, polling |

**Overall System Posture: 🟡 YELLOW** - Functional but requires critical security fixes before production.

---

## Next Steps

1. **Immediate Action**: Remove [`kubernetes/secrets.yaml`](kubernetes/secrets.yaml) from git and enable Vault integration
2. **This Week**: Complete Priority 1 and 2 tasks
3. **Next Sprint**: Address Priority 3 and 4 items for production readiness

---

*Document generated by AI MLOps Architecture Review System*
