from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


class ModelRegisterRequest(BaseModel):
    """Request model for registering a new ML model"""

    name: str = Field(..., description="Model name", min_length=1, max_length=100)
    version: str = Field(..., description="Model version", min_length=1, max_length=50)
    model_type: str = Field(
        ..., description="Model type: classification, regression, clustering"
    )
    framework: str = Field(
        default="sklearn",
        description="ML framework: sklearn, xgboost, lightgbm, pytorch, tensorflow, huggingface",
    )
    description: Optional[str] = Field(None, description="Model description")
    features: List[Dict[str, str]] = Field(..., description="Feature definitions")
    classes: Optional[List[str]] = Field(
        None, description="Class labels for classification"
    )
    metrics: Optional[Dict[str, float]] = Field(None, description="Training metrics")
    # Hugging Face specific fields
    hf_repo_id: Optional[str] = Field(
        None, description="Hugging Face repository ID (e.g., 'bert-base-uncased')"
    )
    hf_token: Optional[str] = Field(
        None, description="Hugging Face token for private repositories"
    )


class ModelRegisterResponse(BaseModel):
    """Response for model registration"""

    model_id: str
    name: str
    version: str
    status: str
    message: str


class ModelListResponse(BaseModel):
    """Response for listing models"""

    models: List[Dict[str, Any]]
    total: int
