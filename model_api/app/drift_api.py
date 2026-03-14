"""
Drift Detection API Endpoints
=============================

FastAPI endpoints for asynchronous drift detection using Celery.

Usage:
    # Trigger drift detection (returns task ID)
    POST /api/v1/drift/detect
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
    GET /api/v1/drift/status/{task_id}
    
    # Get latest result
    GET /api/v1/drift/latest/{model_name}
"""

import os
import logging
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/drift", tags=["drift-detection"])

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

class DriftDetectionRequest(BaseModel):
    """Request to trigger drift detection"""
    model_name: str = Field(..., description="Name of the model to check")
    production_data_path: str = Field(..., description="Path to production data (CSV, Parquet, or S3)")
    reference_data_path: str = Field(..., description="Path to reference/baseline data")
    config: Optional[dict] = Field(
        default=None, 
        description="Optional drift detection configuration"
    )


class DriftDetectionResponse(BaseModel):
    """Response after triggering drift detection"""
    task_id: str
    status: str
    model_name: str
    message: str


class DriftStatusResponse(BaseModel):
    """Response for drift detection task status"""
    task_id: str
    status: str  # "pending", "processing", "completed", "failed"
    model_name: Optional[str] = None
    timestamp: Optional[str] = None
    drift_detected: Optional[bool] = None
    drift_score: Optional[float] = None
    feature_results: Optional[List[dict]] = None
    recommendations: Optional[List[str]] = None
    processing_time_seconds: Optional[float] = None
    error: Optional[str] = None


class BatchDriftRequest(BaseModel):
    """Request to run drift detection on multiple models"""
    models: List[dict] = Field(..., description="List of model configurations")
    schedule: Optional[str] = Field(default="once", description="Schedule: once, hourly, daily")


# ========================
# API Endpoints
# ========================

@router.post("/detect", response_model=DriftDetectionResponse)
async def trigger_drift_detection(
    request: DriftDetectionRequest,
    background_tasks: BackgroundTasks
):
    """
    Trigger asynchronous drift detection for a model.
    
    Returns a task ID that can be used to poll for results.
    """
    celery_app = get_celery_app()
    
    if celery_app is None:
        # Fallback to synchronous processing (not recommended for production)
        logger.warning("Running drift detection synchronously - this will block!")
        try:
            from monitoring.celery_tasks import run_drift_detection
            result = run_drift_detection(
                model_name=request.model_name,
                production_data_path=request.production_data_path,
                reference_data_path=request.reference_data_path,
                config=request.config
            )
            return DriftDetectionResponse(
                task_id=result["task_id"],
                status=result["status"],
                model_name=request.model_name,
                message="Drift detection completed"
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    
    # Submit to Celery queue
    try:
        task = celery_app.send_task(
            "drift_detection.run",
            args=[
                request.model_name,
                request.production_data_path,
                request.reference_data_path,
                request.config
            ],
            kwargs={},
            task_id=None
        )
        
        logger.info(f"Submitted drift detection task {task.id} for {request.model_name}")
        
        return DriftDetectionResponse(
            task_id=task.id,
            status="queued",
            model_name=request.model_name,
            message="Drift detection task queued. Use task_id to poll for results."
        )
        
    except Exception as e:
        logger.error(f"Failed to submit drift detection task: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to queue task: {str(e)}")


@router.get("/status/{task_id}", response_model=DriftStatusResponse)
async def get_drift_status(task_id: str):
    """
    Get the status of a drift detection task.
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
                return DriftStatusResponse(
                    task_id=task_id,
                    status=status_map.get(task_result.state, "unknown"),
                    model_name=stored_result.get("model_name"),
                    timestamp=stored_result.get("timestamp"),
                    drift_detected=stored_result.get("overall_drift_detected"),
                    drift_score=stored_result.get("drift_score"),
                    feature_results=stored_result.get("feature_results"),
                    recommendations=stored_result.get("recommendations"),
                    processing_time_seconds=stored_result.get("processing_time_seconds")
                )
        except Exception:
            pass  # Fall back to basic status
        
        # Basic status response
        return DriftStatusResponse(
            task_id=task_id,
            status=status_map.get(task_result.state, "unknown"),
            error=str(task_result.info) if task_result.failed() else None
        )
        
    except Exception as e:
        logger.error(f"Failed to get task status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/latest/{model_name}", response_model=DriftStatusResponse)
async def get_latest_drift(model_name: str):
    """
    Get the most recent drift detection result for a model.
    """
    import redis
    
    redis_url = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    
    try:
        client = redis.Redis.from_url(redis_url)
        
        # Search for latest result
        keys = client.keys(f"drift:result:*")
        
        latest_result = None
        latest_timestamp = None
        
        for key in keys:
            try:
                import json
                data = json.loads(client.get(key))
                if data.get("model_name") == model_name:
                    ts = data.get("timestamp", "")
                    if not latest_timestamp or ts > latest_timestamp:
                        latest_result = data
                        latest_timestamp = ts
            except Exception:
                continue
        
        if latest_result:
            return DriftStatusResponse(
                task_id=latest_result.get("task_id", ""),
                status=latest_result.get("status", "completed"),
                model_name=latest_result.get("model_name"),
                timestamp=latest_result.get("timestamp"),
                drift_detected=latest_result.get("overall_drift_detected"),
                drift_score=latest_result.get("drift_score"),
                feature_results=latest_result.get("feature_results"),
                recommendations=latest_result.get("recommendations"),
                processing_time_seconds=latest_result.get("processing_time_seconds")
            )
        else:
            raise HTTPException(
                status_code=404,
                detail=f"No drift detection results found for model {model_name}"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get latest drift result: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch", response_model=List[dict])
async def trigger_batch_drift_detection(request: BatchDriftRequest):
    """
    Trigger drift detection for multiple models at once.
    """
    celery_app = get_celery_app()
    
    if celery_app is None:
        raise HTTPException(
            status_code=503,
            detail="Celery not available"
        )
    
    try:
        task = celery_app.send_task(
            "drift_detection.batch",
            args=[request.models, request.schedule]
        )
        
        return [
            {
                "batch_task_id": task.id,
                "status": "queued",
                "message": f"Batch job for {len(request.models)} models queued"
            }
        ]
        
    except Exception as e:
        logger.error(f"Failed to submit batch task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history/{model_name}")
async def get_drift_history(
    model_name: str,
    limit: int = 10
):
    """
    Get drift detection history for a model.
    """
    import redis
    
    redis_url = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    
    try:
        client = redis.Redis.from_url(redis_url)
        keys = client.keys(f"drift:result:*")
        
        results = []
        
        for key in keys:
            try:
                import json
                data = json.loads(client.get(key))
                if data.get("model_name") == model_name:
                    results.append({
                        "task_id": data.get("task_id"),
                        "timestamp": data.get("timestamp"),
                        "drift_detected": data.get("overall_drift_detected"),
                        "drift_score": data.get("drift_score"),
                        "status": data.get("status")
                    })
            except Exception:
                continue
        
        # Sort by timestamp descending
        results.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        
        return results[:limit]
        
    except Exception as e:
        logger.error(f"Failed to get drift history: {e}")
        raise HTTPException(status_code=500, detail=str(e))
