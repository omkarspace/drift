"""
Darpan FastAPI Application Entry Point.
"""

import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import routers
from app.routers import (
    models,
    reflection,
    alerts,
    auth,
    health,
    api_keys,
    webhooks,
    notifications,
    audit_log,
    metrics,
    workspaces,
    export,
    llm_monitoring,
    what_if_sandbox,
    model_health,
    graphql,
    anomaly,
    feature_importance,
    data_residency,
    anomaly,
    feature_importance,
    evaluation,
    embedding_drift,
    prompts,
)

# Import middleware
from app.middleware import setup_middleware

# Import config
from app.config import get_config

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    logger.info("Starting Darpan API...")
    
    config = get_config()
    logger.info(f"Environment: {config.environment}")
    logger.info(f"Debug: {config.debug}")
    
    yield
    
    logger.info("Shutting down Darpan API...")


# Create FastAPI app
app = FastAPI(
    title="Darpan ML Observability API",
    description="ML observability platform for drift detection and quality monitoring",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Setup middleware
setup_middleware(app)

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

# Register routers
app.include_router(models.router, prefix="/api/v1")
app.include_router(reflection.router, prefix="/api/v1")
app.include_router(alerts.router, prefix="/api/v1")
app.include_router(auth.router)
app.include_router(health.router, prefix="/api/v1")
app.include_router(api_keys.router)
app.include_router(webhooks.router)
app.include_router(notifications.router)
app.include_router(audit_log.router)
app.include_router(metrics.router)
app.include_router(workspaces.router)
app.include_router(export.router)
app.include_router(llm_monitoring.router, prefix="/api/v1")
app.include_router(what_if_sandbox.router)
app.include_router(model_health.router)
app.include_router(graphql.router)
app.include_router(data_residency.router)
app.include_router(anomaly.router)
app.include_router(feature_importance.router)
app.include_router(evaluation.router)
app.include_router(embedding_drift.router)
app.include_router(prompts.router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "Darpan ML Observability API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "1.0.0"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)