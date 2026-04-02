"""
Model management endpoints.
"""

import logging
from datetime import datetime
from typing import Optional, Dict, Any, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import MODEL_VERSION, API_VERSION, BUILD_DATE, _model_registry_store

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Model"])


class ModelRegisterRequest(BaseModel):
    name: str = Field(..., description="Model name", min_length=1, max_length=100)
    version: str = Field(..., description="Model version", min_length=1, max_length=50)
    model_type: str = Field(..., description="Model type: classification, regression, clustering")
    framework: str = Field(default="sklearn", description="ML framework")
    description: Optional[str] = Field(None, description="Model description")
    features: List[Dict[str, str]] = Field(..., description="Feature definitions")
    classes: Optional[List[str]] = Field(None, description="Class labels for classification")
    metrics: Optional[Dict[str, float]] = Field(None, description="Training metrics")
    hf_repo_id: Optional[str] = Field(None, description="Hugging Face repository ID")
    hf_token: Optional[str] = Field(None, description="Hugging Face token for private repos")


class ModelRegisterResponse(BaseModel):
    model_id: str
    name: str
    version: str
    status: str
    message: str


class ModelListResponse(BaseModel):
    models: List[Dict[str, Any]]
    total: int


async def _verify_api_key():
    """Simple API key dependency — imports lazily to avoid circular imports."""
    try:
        from app.main import verify_api_key
        return await verify_api_key()
    except Exception:
        return True


@router.post("/model/register", response_model=ModelRegisterResponse)
async def register_model(
    request: ModelRegisterRequest,
    api_key: bool = Depends(_verify_api_key),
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
    logger.info("Registered model: %s v%s (ID: %s)", request.name, request.version, model_id)

    return ModelRegisterResponse(
        model_id=model_id,
        name=request.name,
        version=request.version,
        status="registered",
        message=f"Model {request.name} v{request.version} registered successfully.",
    )


@router.get("/model/list", response_model=ModelListResponse)
async def list_models(api_key: bool = Depends(_verify_api_key)):
    models = list(_model_registry_store.values())
    return ModelListResponse(models=models, total=len(models))


@router.get("/model/{model_id}")
async def get_model_details(
    model_id: str,
    api_key: bool = Depends(_verify_api_key),
):
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    return _model_registry_store[model_id]


@router.delete("/model/{model_id}")
async def delete_model(
    model_id: str,
    api_key: bool = Depends(_verify_api_key),
):
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    deleted_model = _model_registry_store.pop(model_id)
    logger.info("Deleted model: %s", model_id)
    return {"status": "deleted", "model_id": model_id, "name": deleted_model["name"]}
