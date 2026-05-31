"""
Prediction ingestion endpoints for external models via SDK.
"""

import logging
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.config import POSTGRES_AVAILABLE
from app.database import save_reflection_to_db
from app.guardrails import redact_pii
from app.security import verify_api_key_or_token
from app.security import require_roles
from app.audit import log_action

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Ingest"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


class PredictionLogRequest(BaseModel):
    model_id: str = Field(..., description="Model identifier")
    features: Dict[str, Any] = Field(
        ..., description="Input features (flexible schema)"
    )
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


# (Removed legacy _verify_api_key)


@router.post("/predict/log", response_model=PredictionLogResponse)
async def log_prediction(
    request: PredictionLogRequest,
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    prediction_id = str(uuid.uuid4())
    log_action(
        action="log_prediction",
        user=None,
        user_id=None,
        user_role=role,
        resource=request.model_id,
        details={"model_id": request.model_id},
    )

    # Flatten for shared DB helper
    record = {
        "prediction_id": prediction_id,
        "timestamp": int(datetime.utcnow().timestamp()),
        "sepal_length": request.features.get("sepal_length", 0.0),
        "sepal_width": request.features.get("sepal_width", 0.0),
        "petal_length": request.features.get("petal_length", 0.0),
        "petal_width": request.features.get("petal_width", 0.0),
        "prediction": str(request.prediction),
        "actual": str(request.actual) if request.actual else None,
    }

    # Redact PII before persistence
    record = redact_pii(record)

    if POSTGRES_AVAILABLE:
        try:
            await save_reflection_to_db(record)
        except Exception as e:
            logger.error("prediction_log_insert_failed: %s", e)

    # Store tenant_id in memory record for filtering
    record["tenant_id"] = auth.get("tenant_id")
    _predictions_store.append(record)
    logger.info(
        "logged_prediction: model_id=%s prediction_id=%s tenant=%s",
        request.model_id,
        prediction_id,
        record["tenant_id"],
    )

    return PredictionLogResponse(prediction_id=prediction_id, received=True)


@router.post("/predict/log/batch", response_model=BatchPredictionResponse)
async def log_predictions_batch(
    request: BatchPredictionRequest,
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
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
            "tenant_id": auth.get("tenant_id"),
        }

        # Redact PII for batch entries
        log_entry = redact_pii(log_entry)

        _predictions_store.append(log_entry)
        count += 1

    log_action(
        action="log_batch_predictions",
        user=None,
        user_id=None,
        user_role=role,
        resource="batch_predictions",
        details={"count": count},
    )

    return BatchPredictionResponse(count=count, received=True)


@router.get("/predictions/list")
async def list_predictions(
    model_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    # Enforce tenant isolation
    tenant_id = auth.get("tenant_id")
    predictions = [p for p in _predictions_store if p.get("tenant_id") == tenant_id]

    if model_id:
        predictions = [p for p in predictions if p.get("model_id") == model_id]

    predictions = predictions[offset : offset + limit]

    log_action(
        action="list_predictions",
        user=None,
        user_id=None,
        user_role=role,
        resource="predictions",
        details={"model_id": model_id},
    )
    return {
        "predictions": predictions,
        "total": len(_predictions_store),
        "limit": limit,
        "offset": offset,
    }
