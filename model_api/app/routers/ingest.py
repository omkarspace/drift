"""
Prediction ingestion endpoints for external models via SDK.
"""

import logging
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import POSTGRES_AVAILABLE
from app.database import get_db_connection

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Ingest"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


class PredictionLogRequest(BaseModel):
    model_id: str = Field(..., description="Model identifier")
    features: Dict[str, Any] = Field(..., description="Input features (flexible schema)")
    prediction: Any = Field(..., description="Predicted value")
    confidence: Optional[float] = Field(None, description="Confidence score")
    actual: Optional[Any] = Field(None, description="Ground truth (if known)")
    metadata: Optional[Dict[str, Any]] = Field(None, description="Additional context")
    client_timestamp: Optional[str] = Field(None, description="ISO8601 timestamp")


class PredictionLogResponse(BaseModel):
    prediction_id: str
    received: bool


class BatchPredictionRequest(BaseModel):
    predictions: List[PredictionLogRequest]


class BatchPredictionResponse(BaseModel):
    count: int
    received: bool


_predictions_store: List[Dict[str, Any]] = []


async def _verify_api_key():
    try:
        from app.main import verify_api_key
        return await verify_api_key()
    except Exception:
        return True


@router.post("/predict/log", response_model=PredictionLogResponse)
async def log_prediction(
    request: PredictionLogRequest,
    api_key: bool = Depends(_verify_api_key),
):
    prediction_id = str(uuid.uuid4())
    
    log_entry = {
        "prediction_id": prediction_id,
        "model_id": request.model_id,
        "features": request.features,
        "prediction": request.prediction,
        "confidence": request.confidence,
        "actual": request.actual,
        "metadata": request.metadata or {},
        "client_timestamp": request.client_timestamp or datetime.utcnow().isoformat(),
        "created_at": datetime.utcnow(),
    }
    
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                import json
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute("""
                    INSERT INTO predictions (
                        prediction_uuid, model_id, sepal_length, sepal_width,
                        petal_length, petal_width, prediction, confidence,
                        actual_class, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
                """, (
                    prediction_id,
                    request.model_id,
                    request.features.get("sepal_length", 0),
                    request.features.get("sepal_width", 0),
                    request.features.get("petal_length", 0),
                    request.features.get("petal_width", 0),
                    str(request.prediction),
                    request.confidence,
                    str(request.actual) if request.actual else None,
                ))
                conn.commit()
                cursor.close()
                conn.close()
            except Exception as e:
                logger.error("prediction_log_insert_failed: %s", e)
    
    _predictions_store.append(log_entry)
    logger.info("logged_prediction: model_id=%s prediction_id=%s", request.model_id, prediction_id)
    
    return PredictionLogResponse(prediction_id=prediction_id, received=True)


@router.post("/predict/log/batch", response_model=BatchPredictionResponse)
async def log_predictions_batch(
    request: BatchPredictionRequest,
    api_key: bool = Depends(_verify_api_key),
):
    count = 0
    
    for pred in request.predictions:
        prediction_id = str(uuid.uuid4())
        
        log_entry = {
            "prediction_id": prediction_id,
            "model_id": pred.model_id,
            "features": pred.features,
            "prediction": pred.prediction,
            "confidence": pred.confidence,
            "actual": pred.actual,
            "metadata": pred.metadata or {},
            "client_timestamp": pred.client_timestamp or datetime.utcnow().isoformat(),
            "created_at": datetime.utcnow(),
        }
        
        _predictions_store.append(log_entry)
        count += 1
    
    logger.info("logged_batch_predictions: count=%s", count)
    
    return BatchPredictionResponse(count=count, received=True)


@router.get("/predictions/list")
async def list_predictions(
    model_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    api_key: bool = Depends(_verify_api_key),
):
    predictions = _predictions_store
    
    if model_id:
        predictions = [p for p in predictions if p.get("model_id") == model_id]
    
    predictions = predictions[offset:offset + limit]
    
    return {
        "predictions": predictions,
        "total": len(_predictions_store),
        "limit": limit,
        "offset": offset,
    }