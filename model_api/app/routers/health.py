"""
Health and root endpoints.
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import APIKeyHeader

from app.config import (
    MODEL_VERSION, API_VERSION, DATA_DIR,
    POSTGRES_AVAILABLE, REDIS_AVAILABLE,
)
from app.database import get_db_connection
from app.cache import get_redis_client
from app.exceptions import ModelNotLoadedException
from app.schemas.prediction import HealthResponse

router = APIRouter()

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)


@router.get('/', tags=["Root"])
def root():
    return {
        "service": "ML Model API",
        "version": API_VERSION,
        "status": "running",
        "docs": "/docs",
    }


@router.get('/health', response_model=HealthResponse, tags=["Health"])
async def health_check(
    api_key: Optional[str] = Depends(API_KEY_HEADER)
):
    from app.config import model

    model_loaded = model is not None

    db_connected = False
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                db_connected = True
        except Exception:
            pass

    cache_connected = False
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                cache_connected = True
        except Exception:
            pass

    return HealthResponse(
        status="healthy" if model_loaded else "unhealthy",
        version=API_VERSION,
        model_version=MODEL_VERSION,
        model_loaded=model_loaded,
        timestamp=datetime.now().isoformat(),
        database_connected=db_connected,
        cache_connected=cache_connected,
    )


@router.get('/health/ready', tags=["Health"])
async def readiness(
    api_key: Optional[str] = Depends(API_KEY_HEADER)
):
    import os
    from app.config import model

    if model is None:
        raise ModelNotLoadedException()

    try:
        test_file = os.path.join(DATA_DIR, '.write_test')
        with open(test_file, 'w') as f:
            f.write('test')
        os.remove(test_file)
    except Exception as e:
        raise HTTPException(status_code=503, detail="Data directory not writable")

    return {"status": "ready", "timestamp": datetime.now().isoformat()}
