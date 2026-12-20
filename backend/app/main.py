"""
Darpan FastAPI Application Factory & Entry Point.
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.core.error_handlers import register_exception_handlers
from app.middleware import setup_middleware

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Validate configuration and manage application startup/shutdown."""
    cfg = get_settings()
    cfg.validate_for_startup()
    if cfg.database.url.startswith("sqlite"):
        try:
            from app.db.database import DatabaseManager

            DatabaseManager.create_tables()
            logger.info("Initialized local SQLite schema.")
        except Exception as exc:
            logger.warning("SQLite schema initialization skipped: %s", exc)
    logger.info(
        "Starting %s v%s (env=%s, debug=%s)",
        cfg.app_name,
        cfg.version,
        cfg.environment,
        cfg.debug,
    )
    yield
    logger.info("Shutting down %s", cfg.app_name)


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    cfg = get_settings()

    application = FastAPI(
        title=cfg.app_name,
        description=(
            "Self-hosted ML Drift Detection, RAG/LLM Evaluation, "
            "Prompt Registry, and MCP Observability API."
        ),
        version=cfg.version,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    register_exception_handlers(application)
    setup_middleware(application)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(api_v1_router)

    @application.get("/", tags=["System"])
    async def root() -> dict:
        return {
            "name": cfg.app_name,
            "version": cfg.version,
            "docs": "/docs",
            "api_prefix": "/api/v1",
        }

    @application.get("/health", tags=["System"])
    async def health_check() -> dict:
        return {"status": "healthy", "version": cfg.version}

    return application


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=settings.debug)
