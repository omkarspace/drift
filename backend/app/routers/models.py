"""
Model management endpoints.
"""

import logging
from datetime import datetime
from typing import Optional, Dict, Any, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import _model_registry_store
from app.security import verify_api_key_or_token
from app.security import require_roles
from app.audit import log_action

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Model"])


class ModelRegisterRequest(BaseModel):
    name: str = Field(..., description="Model name", min_length=1, max_length=100)
    version: str = Field(..., description="Model version", min_length=1, max_length=50)
    model_type: str = Field(
        ..., description="Model type: classification, regression, clustering"
    )
    framework: str = Field(default="sklearn", description="ML framework")
    description: Optional[str] = Field(None, description="Model description")
    features: List[Dict[str, str]] = Field(..., description="Feature definitions")
    classes: Optional[List[str]] = Field(
        None, description="Class labels for classification"
    )
    metrics: Optional[Dict[str, float]] = Field(None, description="Training metrics")
    hf_repo_id: Optional[str] = Field(None, description="Hugging Face repository ID")
    hf_token: Optional[str] = Field(
        None, description="Hugging Face token for private repos"
    )


class ModelRegisterResponse(BaseModel):
    model_id: str
    name: str
    version: str
    status: str
    message: str


class ModelListResponse(BaseModel):
    models: List[Dict[str, Any]]
    total: int


class HealthScoreResponse(BaseModel):
    score: int
    breakdown: Dict[str, Any]
    trend: str
    status: str
    model_id: str
    computed_at: str


class RecommendationResponse(BaseModel):
    priority: str
    category: str
    title: str
    description: str
    evidence: Dict[str, Any]
    action_items: List[str]
    estimated_impact: Optional[str] = None
    docs_link: Optional[str] = None


class ReferenceDataRequest(BaseModel):
    target_column: Optional[str] = None


class ReferenceDataResponse(BaseModel):
    model_id: str
    file_path: str
    row_count: int
    columns: List[str]
    uploaded_at: str


# (Removed legacy _verify_api_key)


@router.post("/model/register", response_model=ModelRegisterResponse)
async def register_model(
    request: ModelRegisterRequest,
    role: str = Depends(require_roles(["admin", "ml_engineer", "ops"])),
    auth: dict = Depends(verify_api_key_or_token),
):
    model_id = f"{request.name.lower().replace(' ', '-')}-{request.version}"

    if model_id in _model_registry_store:
        raise HTTPException(
            status_code=409,
            detail=f"Model {request.name} v{request.version} already exists",
        )

    model_entry = {
        "model_id": model_id,
        "name": request.name,
        "version": request.version,
        "model_type": request.model_type,
        "framework": request.framework,
        "description": request.description or "",
        "features": request.features,
        "classes": request.classes or [],
        "metrics": request.metrics or {},
        "registered_at": datetime.utcnow().isoformat(),
        "status": "registered",
        "predictions_count": 0,
    }

    if request.hf_repo_id:
        model_entry["hf_repo_id"] = request.hf_repo_id
    if request.hf_token:
        model_entry["hf_token_provided"] = True

    _model_registry_store[model_id] = model_entry
    logger.info(
        "Registered model: %s v%s (ID: %s)", request.name, request.version, model_id
    )
    log_action(
        action="register_model",
        user=None,
        user_id=None,
        user_role=role,
        resource=model_id,
        details={"model_id": model_id, "name": request.name},
    )

    return ModelRegisterResponse(
        model_id=model_id,
        name=request.name,
        version=request.version,
        status="registered",
        message=f"Model {request.name} v{request.version} registered successfully.",
    )


@router.get("/model/list", response_model=ModelListResponse)
async def list_models(
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(
        action="list_models",
        user=None,
        user_id=None,
        user_role=role,
        resource="model",
        details={},
    )
    models = list(_model_registry_store.values())
    return ModelListResponse(models=models, total=len(models))


@router.get("/model/{model_id}")
async def get_model_details(
    model_id: str,
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(
        action="get_model_details",
        user=None,
        user_id=None,
        user_role=role,
        resource=f"model/{model_id}",
        details={"model_id": model_id},
    )
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    return _model_registry_store[model_id]


@router.delete("/model/{model_id}")
async def delete_model(
    model_id: str,
    role: str = Depends(require_roles(["admin", "ml_engineer", "ops"])),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(
        action="delete_model_attempt",
        user=None,
        user_role=role,
        details={"model_id": model_id},
    )
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    deleted_model = _model_registry_store.pop(model_id)
    logger.info("Deleted model: %s", model_id)
    return {"status": "deleted", "model_id": model_id, "name": deleted_model["name"]}


@router.get("/model/{model_id}/health-score", response_model=HealthScoreResponse)
async def get_model_health_score(
    model_id: str,
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(
        action="get_model_health_score",
        user=None,
        user_role=role,
        details={"model_id": model_id},
    )
    from app.recommendations import recommendation_engine
    from app.config import SAMPLE_ALERTS

    try:
        from app.database import get_db_connection

        conn = get_db_connection()
        if conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT COUNT(*) as active_alerts 
                FROM alerts 
                WHERE status = 'firing'
            """)
            result = cursor.fetchone()
            active_alerts = result[0] if result else 0
            conn.close()
        else:
            active_alerts = len(
                [a for a in SAMPLE_ALERTS if a.get("status") == "firing"]
            )
    except Exception:
        active_alerts = len([a for a in SAMPLE_ALERTS if a.get("status") == "firing"])

    drift_score = 0.15
    accuracy = 0.96

    health = recommendation_engine.compute_health_score(
        model_id=model_id,
        drift_score=drift_score,
        accuracy=accuracy,
        active_alerts=active_alerts,
    )

    return HealthScoreResponse(
        score=health["score"],
        breakdown=health["breakdown"],
        trend=health["trend"],
        status=health["status"],
        model_id=model_id,
        computed_at=datetime.utcnow().isoformat(),
    )


@router.get(
    "/model/{model_id}/recommendations", response_model=List[RecommendationResponse]
)
async def get_model_recommendations(
    model_id: str,
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(
        action="get_model_recommendations",
        user=None,
        user_role=role,
        details={"model_id": model_id},
    )
    from app.recommendations import recommendation_engine, DriftResult, Alert

    try:
        from app.database import get_db_connection

        conn = get_db_connection()
        if conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT alert_name, severity, message, metric_name, metric_value, threshold, status, fired_at
                FROM alerts WHERE status = 'firing' ORDER BY fired_at DESC LIMIT 5
            """)
            alerts = cursor.fetchall()
            conn.close()
            firing_alerts = [
                Alert(
                    id=i,
                    alert_name=a[0],
                    severity=a[1],
                    message=a[2],
                    metric_name=a[3],
                    metric_value=a[4],
                    threshold=a[5],
                    status=a[6],
                    fired_at=a[7] if a[7] else datetime.utcnow(),
                )
                for i, a in enumerate(alerts, 1)
            ]
        else:
            firing_alerts = []
    except Exception:
        firing_alerts = []

    drift_result = DriftResult(
        overall_drift_score=0.15,
        feature_drift={"petal_width": 0.12, "petal_length": 0.08},
        prediction_drift=0.1,
        data_drift=0.15,
        computed_at=datetime.utcnow(),
    )

    accuracy = 0.96

    recommendations = recommendation_engine.get_recommendations(
        model_id=model_id,
        drift_result=drift_result,
        accuracy=accuracy,
        alert=firing_alerts[0] if firing_alerts else None,
    )

    return [
        RecommendationResponse(
            priority=rec.priority,
            category=rec.category,
            title=rec.title,
            description=rec.description,
            evidence=rec.evidence,
            action_items=rec.action_items,
            estimated_impact=rec.estimated_impact,
            docs_link=rec.docs_link,
        )
        for rec in recommendations
    ]


@router.post("/model/{model_id}/reference")
async def set_reference_data(
    model_id: str,
    request: ReferenceDataRequest,
    role: str = Depends(require_roles(["admin", "ml_engineer", "ops"])),
    auth: dict = Depends(verify_api_key_or_token),
):
    import os
    import pandas as pd

    model_dir = os.path.join("/app/data", model_id)
    os.makedirs(model_dir, exist_ok=True)

    log_action(
        action="set_reference_data",
        user=None,
        user_role=role,
        details={"model_id": model_id},
    )
    reference_path = os.path.join(model_dir, "reference.csv")

    iris = load_iris()
    df = pd.DataFrame(
        iris.data,
        columns=["sepal_length", "sepal_width", "petal_length", "petal_width"],
    )
    df.to_csv(reference_path, index=False)

    return ReferenceDataResponse(
        model_id=model_id,
        file_path=reference_path,
        row_count=len(df),
        columns=list(df.columns),
        uploaded_at=datetime.utcnow().isoformat(),
    )


def load_iris():
    """Lazy import for sklearn iris dataset."""
    from sklearn.datasets import load_iris

    return load_iris()
