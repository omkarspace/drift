"""
Anomaly detection API endpoints.
"""

import logging
from typing import Optional, List
from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/anomaly", tags=["Anomaly"])


class AnomalyDetectionRequest(BaseModel):
    """Request for anomaly detection."""
    model_id: str
    features: dict
    method: str = Field(default="iqr", pattern="^(iqr|zscore)$")


class AnomalyResponse(BaseModel):
    """Anomaly detection response."""
    model_id: str
    anomalies: List[dict]
    status: str


@router.post("/detect", response_model=AnomalyResponse)
async def detect_anomalies(
    request: AnomalyDetectionRequest,
    workspace_id: str = Query("default")
):
    """Detect anomalies in features."""
    from app.services.anomaly import AnomalyDetector
    
    # Get historical data for baseline
    # In production, fetch from database
    reflections = []
    
    detector = AnomalyDetector()
    
    if len(reflections) >= 100:
        detector.learn_baseline(reflections)
    
    anomalies = detector.detect_anomalies(request.features, request.method)
    
    return AnomalyResponse(
        model_id=request.model_id,
        anomalies=anomalies,
        status="anomaly_detected" if anomalies else "normal"
    )


@router.post("/learn-baseline")
async def learn_baseline(
    model_id: str,
    sample_size: int = Query(1000, ge=100, le=10000),
    workspace_id: str = Query("default")
):
    """Learn baseline from historical data."""
    from app.services.anomaly import AnomalyDetector
    
    detector = AnomalyDetector()
    
    # Fetch sample reflections
    # In production, query database
    sample_reflections = []
    
    result = detector.learn_baseline(sample_reflections)
    
    return {
        "model_id": model_id,
        "baseline_learned": True,
        **result
    }


@router.get("/prediction-drift")
async def detect_prediction_drift(
    model_id: str,
    recent_window: int = Query(100, ge=10, le=1000),
    baseline_window: int = Query(1000, ge=100, le=10000),
    workspace_id: str = Query("default")
):
    """Detect prediction distribution drift."""
    from app.services.anomaly import AnomalyDetector
    
    # Fetch data
    # In production, query database
    recent_predictions = []
    baseline_predictions = []
    
    detector = AnomalyDetector()
    result = detector.detect_prediction_drift(recent_predictions, baseline_predictions)
    
    return result


@router.get("/latency-spike")
async def check_latency_spike(
    model_id: str,
    window_size: int = Query(100, ge=10, le=1000),
    workspace_id: str = Query("default")
):
    """Check for latency spikes."""
    from app.services.anomaly import AnomalyDetector
    
    # Fetch latency data
    latency_history = []
    
    detector = AnomalyDetector()
    result = detector.detect_latency_spike(latency_history, window_size)
    
    return result or {"status": "normal", "message": "No latency anomalies detected"}


@router.get("/model/{model_id}/anomalies")
async def get_model_anomalies(
    model_id: str,
    days: int = Query(7, ge=1, le=30),
    limit: int = Query(100, ge=1, le=1000),
    workspace_id: str = Query("default")
):
    """Get recent anomalies for a model."""
    # In production, query from database
    
    return {
        "model_id": model_id,
        "anomalies": [],
        "count": 0,
        "period_days": days
    }