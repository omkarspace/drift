"""
Darpan (Mirror) API Endpoints
=============================

FastAPI endpoints for high-fidelity ML monitoring and reflexive observation.

Usage:
    # Trigger mirror reflection (returns task ID)
    POST /api/v1/darpan/reflect
    {
        "model_name": "iris_model",
        "production_data_path": "s3://bucket/production.csv",
        "reference_data_path": "s3://bucket/reference.csv"
    }
    
    # Response:
    {
        "task_id": "abc-123",
        "status": "queued",
        "model_name": "iris_model"
    }
    
    # Poll for results
    GET /api/v1/darpan/status/{task_id}
    
    # Get latest reflection
    GET /api/v1/darpan/latest/{model_name}
"""

import os
import logging
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel, Field
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/darpan", tags=["darpan-mirror"])

# Celery app - lazy import to avoid startup issues
def get_celery_app():
    """Lazy import of Celery app"""
    try:
        from monitoring.celery_tasks import app as celery_app
        return celery_app
    except ImportError:
        logger.warning("Celery not available - using sync fallback")
        return None


# ========================
# Request/Response Models
# ========================

class MirrorReflectionRequest(BaseModel):
    """Request to trigger mirror reflection (drift detection)"""
    model_name: str = Field(..., description="Name of the model to reflect")
    production_data_path: str = Field(..., description="Path to production data (CSV, Parquet, or S3)")
    reference_data_path: str = Field(..., description="Path to reference/baseline data")
    config: Optional[dict] = Field(
        default=None, 
        description="Optional reflection configuration"
    )


class MirrorReflectionResponse(BaseModel):
    """Response after triggering mirror reflection"""
    task_id: str
    status: str
    model_name: str
    message: str


class MirrorStatusResponse(BaseModel):
    """Response for mirror reflection task status"""
    task_id: str
    status: str  # "pending", "processing", "completed", "failed"
    model_name: Optional[str] = None
    timestamp: Optional[str] = None
    reflection_detected: Optional[bool] = None
    mirror_score: Optional[float] = None
    feature_results: Optional[List[dict]] = None
    recommendations: Optional[List[str]] = None
    processing_time_seconds: Optional[float] = None
    error: Optional[str] = None


class BatchReflectionRequest(BaseModel):
    """Request to run mirror reflection on multiple models"""
    models: List[dict] = Field(..., description="List of model configurations")
    schedule: Optional[str] = Field(default="once", description="Schedule: once, hourly, daily")


# ========================
# API Endpoints
# ========================

@router.post("/reflect", response_model=MirrorReflectionResponse)
async def trigger_mirror_reflection(
    request: MirrorReflectionRequest,
    background_tasks: BackgroundTasks,
    auth: dict = Depends(verify_api_key_or_token)
):
    """
    Trigger asynchronous mirror reflection for a model.
    
    Returns a task ID that can be used to poll for status.
    """
    celery_app = get_celery_app()
    
    if celery_app is None:
        # Fallback to synchronous processing
        logger.warning("Running mirror reflection synchronously - this will block!")
        try:
            from monitoring.celery_tasks import run_reflection_detection
            result = run_reflection_detection(
                model_name=request.model_name,
                production_data_path=request.production_data_path,
                reference_data_path=request.reference_data_path,
                config=request.config
            )
            return MirrorReflectionResponse(
                task_id=result["task_id"],
                status=result["status"],
                model_name=request.model_name,
                message="Mirror reflection completed"
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    
    # Submit to Celery queue
    try:
        task = celery_app.send_task(
            "drift_detection.run", # Internal task name remains for now to avoid breaking celery
            args=[
                request.model_name,
                request.production_data_path,
                request.reference_data_path,
                request.config,
                auth.get("tenant_id")
            ],
            kwargs={},
            task_id=None
        )
        
        logger.info(f"Submitted mirror reflection task {task.id} for {request.model_name}")
        
        return MirrorReflectionResponse(
            task_id=task.id,
            status="queued",
            model_name=request.model_name,
            message="Mirror reflection task queued. Use task_id to poll for results."
        )
        
    except Exception as e:
        logger.error(f"Failed to submit mirror reflection task: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to queue task: {str(e)}")


@router.get("/status/{task_id}", response_model=MirrorStatusResponse)
async def get_reflection_status(
    task_id: str,
    auth: dict = Depends(verify_api_key_or_token)
):
    """
    Get the status of a mirror reflection task.
    """
    celery_app = get_celery_app()
    
    if celery_app is None:
        raise HTTPException(
            status_code=503, 
            detail="Celery not available - status cannot be checked"
        )
    
    try:
        # Check Celery task status
        task_result = celery_app.AsyncResult(task_id)
        
        status_map = {
            "PENDING": "pending",
            "STARTED": "processing",
            "SUCCESS": "completed",
            "FAILURE": "failed",
            "RETRY": "processing"
        }
        
        # Check if we have a stored result in Redis
        try:
            from monitoring.celery_tasks import get_task_status
            stored_result = get_task_status(task_id)
            
            if stored_result:
                return MirrorStatusResponse(
                    task_id=task_id,
                    status=status_map.get(task_result.state, "unknown"),
                    model_name=stored_result.get("model_name"),
                    timestamp=stored_result.get("timestamp"),
                    reflection_detected=stored_result.get("overall_reflection_detected"),
                    mirror_score=stored_result.get("mirror_score"),
                    feature_results=stored_result.get("feature_results"),
                    recommendations=stored_result.get("recommendations"),
                    processing_time_seconds=stored_result.get("processing_time_seconds")
                )
        except Exception:
            pass
        
        return MirrorStatusResponse(
            task_id=task_id,
            status=status_map.get(task_result.state, "unknown"),
            error=str(task_result.info) if task_result.failed() else None
        )
        
    except Exception as e:
        logger.error(f"Failed to get reflection status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/latest/{model_name}", response_model=MirrorStatusResponse)
async def get_latest_reflection(
    model_name: str,
    auth: dict = Depends(verify_api_key_or_token)
):
    """
    Get the most recent mirror reflection result for a model.
    """
    import redis
    
    redis_url = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    
    try:
        client = redis.Redis.from_url(redis_url)
        
        tenant_id = auth.get("tenant_id")
        tenant_prefix = f"tenant:{tenant_id}:" if tenant_id else ""
        index_key = f"darpan:{tenant_prefix}history:{model_name}"
        latest_task_ids = client.zrevrange(index_key, 0, 0)
        
        if not latest_task_ids:
            raise HTTPException(
                status_code=404,
                detail=f"No reflection results found for model {model_name}"
            )
            
        latest_task_id = latest_task_ids[0].decode('utf-8') if isinstance(latest_task_ids[0], bytes) else latest_task_ids[0]
        
        result_key = f"darpan:result:{latest_task_id}"
        result_data = client.get(result_key)
        
        if not result_data:
            raise HTTPException(
                status_code=404,
                detail=f"Result for task {latest_task_id} has expired or was removed"
            )
            
        import json
        latest_result = json.loads(result_data)
        
        return MirrorStatusResponse(
            task_id=latest_result.get("task_id", ""),
            status=latest_result.get("status", "completed"),
            model_name=latest_result.get("model_name"),
            timestamp=latest_result.get("timestamp"),
            reflection_detected=latest_result.get("overall_reflection_detected"),
            mirror_score=latest_result.get("mirror_score"),
            feature_results=latest_result.get("feature_results"),
            recommendations=latest_result.get("recommendations"),
            processing_time_seconds=latest_result.get("processing_time_seconds")
        )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get latest reflection: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch-reflect", response_model=List[dict])
async def trigger_batch_reflection(
    request: BatchReflectionRequest,
    auth: dict = Depends(verify_api_key_or_token)
):
    """
    Trigger mirror reflection for multiple models at once.
    """
    celery_app = get_celery_app()
    
    if celery_app is None:
        raise HTTPException(
            status_code=503,
            detail="Celery not available"
        )
    
    try:
        # Add tenant_id to each model config in batch
        tenant_id = auth.get("tenant_id")
        for model in request.models:
            model["tenant_id"] = tenant_id

        task = celery_app.send_task(
            "drift_detection.batch",
            args=[request.models, request.schedule]
        )
        
        return [
            {
                "batch_task_id": task.id,
                "status": "queued",
                "message": f"Batch reflection for {len(request.models)} models queued"
            }
        ]
        
    except Exception as e:
        logger.error(f"Failed to submit batch reflection: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history/{model_name}")
async def get_reflection_history(
    model_name: str,
    limit: int = 10,
    auth: dict = Depends(verify_api_key_or_token)
):
    """
    Get reflection history for a model.
    """
    import redis
    
    redis_url = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    
    try:
        client = redis.Redis.from_url(redis_url)
        
        tenant_id = auth.get("tenant_id")
        tenant_prefix = f"tenant:{tenant_id}:" if tenant_id else ""
        index_key = f"darpan:{tenant_prefix}history:{model_name}"
        task_ids = client.zrevrange(index_key, 0, limit - 1)
        
        if not task_ids:
            return []
            
        results = []
        import json
        
        for task_id in task_ids:
            task_id_str = task_id.decode('utf-8') if isinstance(task_id, bytes) else task_id
            result_data = client.get(f"darpan:result:{task_id_str}")
            if result_data:
                data = json.loads(result_data)
                results.append({
                    "task_id": data.get("task_id"),
                    "timestamp": data.get("timestamp"),
                    "reflection_detected": data.get("overall_reflection_detected"),
                    "mirror_score": data.get("mirror_score"),
                    "status": data.get("status")
                })
        
        return results
        
    except Exception as e:
        logger.error(f"Failed to get reflection history: {e}")
        raise HTTPException(status_code=500, detail=str(e))
