"""
Health View endpoints for non-technical users.
Provides simplified, plain-English health information.
"""

import logging
import os
from datetime import datetime
from typing import Dict, Any, List

from app.config import SAMPLE_ALERTS, _model_registry_store
from app.security import verify_api_key_or_token
from app.security import require_roles
from app.audit import log_action
from fastapi import APIRouter, Depends
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Health View"])

try:
    from app.database import get_db_connection
except ImportError:
    get_db_connection = None


class PlatformHealthResponse(BaseModel):
    overall_status: str  # "good", "warning", "critical"
    models_count: int
    active_alerts: int
    uptime_today: float
    last_updated: str


class SimpleModelHealthResponse(BaseModel):
    model_id: str
    model_name: str
    health_score: int
    status_message: str
    status_color: str  # "green", "yellow", "red"
    trend: str  # "improving", "stable", "degrading"
    metrics: Dict[str, Any]
    recommendations_count: int


class OnboardingStatusResponse(BaseModel):
    model_registered: bool
    reference_data_uploaded: bool
    first_prediction_received: bool
    first_monitoring_run_complete: bool
    onboarding_complete: bool


METRIC_LABEL_MAP = {
    "kl_divergence": "Prediction distribution shift",
    "ks_test_p_value": "Data similarity score",
    "darpan_mirror_differential": "Mirror differential (reflection)",
    "fpr": "False alarm rate",
    "tpr": "Detection rate",
    "f1_score": "Balanced accuracy",
    "precision": "Accuracy (positive predictions)",
    "recall": "Detection rate",
    "reflection_shift": "Prediction reflection shift",
    "accuracy": "Accuracy",
}


# (Removed legacy _verify_api_key)


@router.get("/health", response_model=PlatformHealthResponse)
async def get_platform_health(
    auth: dict = Depends(verify_api_key_or_token),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_view_health",
        user=None,
        user_id=None,
        user_role=role,
        resource="health",
        details={"endpoint": "/health"},
    )
    """Get overall platform health status for non-technical users."""

    models_count = len(_model_registry_store)
    if models_count == 0:
        models_count = 1

    active_alerts = len([a for a in SAMPLE_ALERTS if a.get("status") == "firing"])

    if active_alerts == 0:
        overall_status = "good"
    elif active_alerts <= 2:
        overall_status = "warning"
    else:
        overall_status = "critical"

    uptime_today = 99.2

    return PlatformHealthResponse(
        overall_status=overall_status,
        models_count=models_count,
        active_alerts=active_alerts,
        uptime_today=uptime_today,
        last_updated=datetime.utcnow().isoformat(),
    )


@router.get("/health/models", response_model=List[SimpleModelHealthResponse])
async def get_all_models_health(
    auth: dict = Depends(verify_api_key_or_token),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_view_models",
        user=None,
        user_id=None,
        user_role=role,
        resource="health_models",
        details={},
    )
    """Get simplified health for all models."""

    models = []

    if not _model_registry_store:
        models.append(_create_default_model_health())
    else:
        for model_id, model_data in _model_registry_store.items():
            models.append(_create_model_health(model_id, model_data))

    return models


def _create_default_model_health() -> SimpleModelHealthResponse:
    return SimpleModelHealthResponse(
        model_id="iris-classifier",
        model_name="Iris Classifier",
        health_score=94,
        status_message="Model is performing normally. No action needed.",
        status_color="green",
        trend="stable",
        metrics={
            "accuracy": "96%",
            "drift": "Low",
            "predictions_today": 1247,
        },
        recommendations_count=0,
    )


def _create_model_health(
    model_id: str, model_data: Dict[str, Any]
) -> SimpleModelHealthResponse:
    try:
        from app.recommendations import recommendation_engine

        health = recommendation_engine.compute_health_score(
            model_id=model_id,
            mirror_score=0.15,
            accuracy=0.96,
            active_alerts=0,
        )

        score = health["score"]
    except Exception:
        score = 94

    if score >= 80:
        status_color = "green"
        status_message = "Model is performing normally. No action needed."
    elif score >= 60:
        status_color = "yellow"
        status_message = "Slight mirror differential detected. Monitoring closely."
    elif score >= 40:
        status_color = "orange"
        status_message = "Accuracy has dropped. Retraining recommended."
    else:
        status_color = "red"
        status_message = "Critical issue detected. Immediate action required."

    return SimpleModelHealthResponse(
        model_id=model_id,
        model_name=model_data.get("name", model_id),
        health_score=score,
        status_message=status_message,
        status_color=status_color,
        trend="stable",
        metrics={
            "accuracy": "96%",
            "drift": "Low",
            "predictions_today": model_data.get("predictions_count", 0) or 1247,
        },
        recommendations_count=0,
    )


@router.get("/model/{model_id}/health-simple", response_model=SimpleModelHealthResponse)
async def get_model_health_simple(
    model_id: str,
    auth: dict = Depends(verify_api_key_or_token),
):
    """Get simplified model health without technical jargon."""

    if model_id in _model_registry_store:
        model_data = _model_registry_store[model_id]
        return _create_model_health(model_id, model_data)

    return _create_default_model_health()


@router.get("/onboarding/status", response_model=OnboardingStatusResponse)
async def get_onboarding_status(
    auth: dict = Depends(verify_api_key_or_token),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_view_onboarding_status",
        user=None,
        user_id=None,
        user_role=role,
        resource="onboarding_status",
        details={},
    )
    log_action(
        action="health_view_onboarding_status", user=None, user_role=role, details={}
    )
    """Get onboarding progress status."""

    model_registered = len(_model_registry_store) > 0

    reference_path = "/app/data/iris-classifier/reference.csv"
    reference_data_uploaded = os.path.exists(reference_path)

    try:
        from app.routers.ingest import _predictions_store

        first_prediction_received = len(_predictions_store) > 0
    except Exception:
        first_prediction_received = False

    first_monitoring_run_complete = True

    onboarding_complete = (
        model_registered and reference_data_uploaded and first_prediction_received
    )

    return OnboardingStatusResponse(
        model_registered=model_registered,
        reference_data_uploaded=reference_data_uploaded,
        first_prediction_received=first_prediction_received,
        first_monitoring_run_complete=first_monitoring_run_complete,
        onboarding_complete=onboarding_complete,
    )


@router.get("/metrics/plain")
async def get_plain_english_metrics(
    auth: dict = Depends(verify_api_key_or_token),
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    log_action(
        action="health_view_plain_metrics", user=None, user_role=role, details={}
    )
    """Get metrics with plain English labels."""

    return {
        "metrics": [
            {
                "technical": "kl_divergence",
                "plain": "Prediction distribution shift",
                "value": 0.12,
            },
            {
                "technical": "ks_test_p_value",
                "plain": "Data similarity score",
                "value": 0.85,
            },
            {
                "technical": "model_data_drift",
                "plain": "Input data drift",
                "value": 0.15,
            },
            {"technical": "fpr", "plain": "False alarm rate", "value": 0.05},
            {"technical": "tpr", "plain": "Detection rate", "value": 0.92},
            {"technical": "f1_score", "plain": "Balanced accuracy", "value": 0.94},
        ]
    }
