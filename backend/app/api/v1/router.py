"""
Central API v1 router registry.

All active domain routers are registered here so URL prefixes, tags,
and API versioning stay consistent and easy to audit.
"""

from fastapi import APIRouter

from app.routers import (
    alerts,
    anomaly,
    api_keys,
    audit_log,
    auth,
    embedding_drift,
    evaluation,
    export,
    feature_importance,
    health,
    ingest,
    llm_monitoring,
    metrics,
    model_health,
    models,
    notifications,
    prompts,
    reflection,
    webhooks,
    workspaces,
)

api_v1_router = APIRouter()

# Core ML Observability & Drift
api_v1_router.include_router(models.router, prefix="/api/v1")
api_v1_router.include_router(ingest.router)
api_v1_router.include_router(reflection.router, prefix="/api/v1")
api_v1_router.include_router(embedding_drift.router)
api_v1_router.include_router(anomaly.router)
api_v1_router.include_router(feature_importance.router)

# LLM & RAG Evaluation + Prompt Registry
api_v1_router.include_router(llm_monitoring.router, prefix="/api/v1")
api_v1_router.include_router(evaluation.router)
api_v1_router.include_router(prompts.router)

# Alerting, Webhooks & Notifications
api_v1_router.include_router(alerts.router, prefix="/api/v1")
api_v1_router.include_router(webhooks.router)
api_v1_router.include_router(notifications.router)

# Platform: Auth, Workspaces, API Keys, Audit, Health, Metrics, Export
api_v1_router.include_router(auth.router)
api_v1_router.include_router(api_keys.router)
api_v1_router.include_router(workspaces.router)
api_v1_router.include_router(audit_log.router)
api_v1_router.include_router(health.router, prefix="/api/v1")
api_v1_router.include_router(model_health.router)
api_v1_router.include_router(metrics.router)
api_v1_router.include_router(export.router)
