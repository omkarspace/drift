from pydantic import BaseModel, Field
from typing import Optional


class SliceMetricResponse(BaseModel):
    """Response model for slice metrics"""

    slice_name: str
    slice_value: str
    model_version: str
    sample_size: int
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1: Optional[float] = None
    tpr: Optional[float] = None  # True Positive Rate
    fpr: Optional[float] = None  # False Positive Rate
    drift_score: Optional[float] = None
    calculated_at: Optional[str] = None


class CustomMetricCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    query: str = Field(..., min_length=1)
    threshold: float
    direction: str = Field(default="above", pattern="^(above|below)$")
    description: Optional[str] = None


class CustomMetricResponse(BaseModel):
    name: str
    query: str
    threshold: float
    direction: str
    description: Optional[str] = None
    value: Optional[float] = None
    triggered: Optional[bool] = None


class CustomMetricEvaluationResponse(BaseModel):
    name: str
    value: float
    threshold: float
    direction: str
    triggered: bool
    query: str
    description: str
