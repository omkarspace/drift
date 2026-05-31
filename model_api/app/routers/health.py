"""
Health and root endpoints.
"""

from datetime import datetime
from typing import Optional

import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import APIKeyHeader

from app.config import (
    MODEL_VERSION,
    API_VERSION,
    DATA_DIR,
    POSTGRES_AVAILABLE,
    REDIS_AVAILABLE,
)
from app.database import get_db_connection
from app.cache import get_redis_client
from app.schemas.reflection import HealthResponse
from app.security import require_roles
from app.audit import log_action
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)


@router.get("/", tags=["Root"])
def root():
    return {
        "service": "ML Model API",
        "version": API_VERSION,
        "status": "running",
        "docs": "/docs",
    }


@router.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check(
    api_key: Optional[str] = Depends(API_KEY_HEADER),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_check",
        user=None,
        user_id=None,
        user_role=role,
        resource="health",
        details={"endpoint": "/health"},
    )
    from app.config import model

    model_loaded = model is not None

    db_connected = False
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                db_connected = True
        except Exception as e:
            logger.debug(f"Database health check failed: {e}")

    cache_connected = False
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                cache_connected = True
        except Exception as e:
            logger.debug(f"Redis health check failed: {e}")

    return HealthResponse(
        status="healthy" if model_loaded else "unhealthy",
        version=API_VERSION,
        model_version=MODEL_VERSION,
        model_loaded=model_loaded,
        timestamp=datetime.now().isoformat(),
        database_connected=db_connected,
        cache_connected=cache_connected,
    )


@router.get("/health/ready", tags=["Health"])
async def readiness(
    api_key: Optional[str] = Depends(API_KEY_HEADER),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_readiness",
        user=None,
        user_role=role,
        details={"endpoint": "/health/ready"},
    )
    """
    Comprehensive readiness check. Only returns 200 when the service
    can actually serve predictions — model is warm, DB is responsive,
    cache is reachable. Used by K8s readiness and startup probes.
    """
    import os
    from app.config import model

    checks = {}

    # 1. Model loaded and warm (can we actually predict?)
    checks["model_loaded"] = model is not None
    if model is not None:
        try:
            test_input = np.array([[5.1, 3.5, 1.4, 0.2]])
            model.predict(test_input)
            checks["inference_warm"] = True
        except Exception:
            checks["inference_warm"] = False
    else:
        checks["inference_warm"] = False

    # 2. Database responsive (not just "available" — actually responds to a query)
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                cursor = conn.cursor()
                cursor.execute("SELECT 1")
                cursor.fetchone()
                cursor.close()
                conn.close()
                checks["database"] = True
            else:
                checks["database"] = False
        except Exception:
            checks["database"] = False
    else:
        checks["database"] = True  # Not required, so don't block readiness

    # 3. Redis responsive
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                checks["cache"] = True
            else:
                checks["cache"] = False
        except Exception:
            checks["cache"] = False
    else:
        checks["cache"] = True  # Not required, so don't block readiness

    # 4. Data directory writable
    try:
        test_file = os.path.join(DATA_DIR, ".write_test")
        with open(test_file, "w") as f:
            f.write("test")
        os.remove(test_file)
        checks["data_dir_writable"] = True
    except Exception:
        checks["data_dir_writable"] = False

    all_ready = all(checks.values())
    if not all_ready:
        raise HTTPException(
            status_code=503,
            detail={
                "status": "not_ready",
                "checks": checks,
                "timestamp": datetime.now().isoformat(),
            },
        )

    return {
        "status": "ready",
        "checks": checks,
        "timestamp": datetime.now().isoformat(),
    }
