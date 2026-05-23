"""
Model Health Monitoring API.
"""

import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from dataclasses import dataclass
from enum import Enum

from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/health", tags=["Health"])


class HealthStatus(str, Enum):
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    UNHEALTHY = "unhealthy"
    UNKNOWN = "unknown"


class ComponentStatus(BaseModel):
    name: str
    status: HealthStatus
    message: Optional[str] = None
    details: Optional[Dict[str, Any]] = None


class ModelHealth(BaseModel):
    model_id: str
    status: HealthStatus
    score: float = Field(..., ge=0, le=1)
    components: List[ComponentStatus]
    checked_at: str
    uptime_percentage: float
    avg_latency_ms: Optional[float]
    error_rate: float


class SystemHealth(BaseModel):
    overall_status: HealthStatus
    score: float
    components: List[ComponentStatus]
    checked_at: str
    version: str


# In-memory health data (use database in production)
_health_cache = {}


def _calculate_health_score(components: List[ComponentStatus]) -> float:
    """Calculate overall health score from components."""
    if not components:
        return 0.5
    
    weights = {
        "accuracy": 0.25,
        "latency": 0.20,
        "errors": 0.20,
        "drift": 0.25,
        "data_quality": 0.10
    }
    
    score = 0.0
    for comp in components:
        weight = weights.get(comp.name.lower(), 0.1)
        if comp.status == HealthStatus.HEALTHY:
            score += weight * 1.0
        elif comp.status == HealthStatus.DEGRADED:
            score += weight * 0.5
        else:
            score += weight * 0.0
    
    return score


@router.get("/models/{model_id}", response_model=ModelHealth)
async def get_model_health(
    model_id: str,
    workspace_id: str = Query("default")
):
    """Get health status for a specific model."""
    
    # Mock health data (replace with real checks)
    components = [
        ComponentStatus(
            name="Accuracy",
            status=HealthStatus.HEALTHY if 0.9 > 0.85 else HealthStatus.DEGRADED,
            message="Within acceptable range",
            details={"current": 0.92, "threshold": 0.85}
        ),
        ComponentStatus(
            name="Latency",
            status=HealthStatus.HEALTHY if 150 < 200 else HealthStatus.DEGRADED,
            message="P99 latency",
            details={"p50": 45, "p99": 150, "threshold": 200}
        ),
        ComponentStatus(
            name="Errors",
            status=HealthStatus.HEALTHY if 0.01 < 0.05 else HealthStatus.UNHEALTHY,
            message="Error rate",
            details={"rate": 0.01, "threshold": 0.05}
        ),
        ComponentStatus(
            name="Drift",
            status=HealthStatus.HEALTHY if 0.08 < 0.15 else HealthStatus.DEGRADED,
            message="Drift score",
            details={"score": 0.08, "threshold": 0.15}
        ),
        ComponentStatus(
            name="Data Quality",
            status=HealthStatus.HEALTHY,
            message="No data quality issues",
            details={"null_ratio": 0.01, "duplicate_ratio": 0.0}
        ),
    ]
    
    score = _calculate_health_score(components)
    
    overall_status = (
        HealthStatus.HEALTHY if score >= 0.8 else
        HealthStatus.DEGRADED if score >= 0.5 else
        HealthStatus.UNHEALTHY
    )
    
    return ModelHealth(
        model_id=model_id,
        status=overall_status,
        score=score,
        components=components,
        checked_at=datetime.now().isoformat(),
        uptime_percentage=99.8,
        avg_latency_ms=45.2,
        error_rate=0.01
    )


@router.get("/models", response_model=List[ModelHealth])
async def list_model_health(
    workspace_id: str = Query("default"),
    status: Optional[HealthStatus] = None
):
    """List health for all models."""
    
    # Mock models
    models = ["churn-prediction-v2", "fraud-detector", "recommendation-engine"]
    
    results = []
    for model_id in models:
        health = await get_model_health(model_id, workspace_id)
        
        if status is None or health.status == status:
            results.append(health)
    
    return results


@router.get("", response_model=SystemHealth)
async def get_system_health():
    """Get overall system health."""
    
    components = [
        ComponentStatus(
            name="API",
            status=HealthStatus.HEALTHY,
            message="API responding normally"
        ),
        ComponentStatus(
            name="Database",
            status=HealthStatus.HEALTHY,
            message="PostgreSQL connection healthy"
        ),
        ComponentStatus(
            name="Cache",
            status=HealthStatus.HEALTHY,
            message="Redis connected"
        ),
        ComponentStatus(
            name="Background Jobs",
            status=HealthStatus.HEALTHY,
            message="No backlog"
        ),
    ]
    
    score = _calculate_health_score(components)
    overall = (
        HealthStatus.HEALTHY if score >= 0.8 else
        HealthStatus.DEGRADED if score >= 0.5 else
        HealthStatus.UNHEALTHY
    )
    
    return SystemHealth(
        overall_status=overall,
        score=score,
        components=components,
        checked_at=datetime.now().isoformat(),
        version="1.0.0"
    )


@router.get("/ready")
async def readiness_check():
    """Kubernetes readiness probe."""
    return {"status": "ready"}


@router.get("/live")
async def liveness_check():
    """Kubernetes liveness probe."""
    return {"status": "alive"}


@router.post("/models/{model_id}/reset")
async def reset_model_health(
    model_id: str,
    workspace_id: str = Query("default")
):
    """Reset health metrics for a model."""
    
    # In production, reset cached metrics
    return {
        "message": f"Health metrics reset for model {model_id}",
        "model_id": model_id
    }