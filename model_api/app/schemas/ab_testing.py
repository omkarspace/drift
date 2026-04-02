from pydantic import BaseModel, Field
from typing import Optional


class ABExperimentCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    model_a: str = Field(..., min_length=1, max_length=100)
    model_b: str = Field(..., min_length=1, max_length=100)
    traffic_split: float = Field(default=0.5, ge=0.0, le=1.0)


class ABExperimentResponse(BaseModel):
    id: int
    name: str
    model_a: str
    model_b: str
    traffic_split: float
    status: str
    created_at: str
    total_predictions_a: int = 0
    total_predictions_b: int = 0
    accuracy_a: Optional[float] = None
    accuracy_b: Optional[float] = None
    p_value: Optional[float] = None
    winner: Optional[str] = None
    confidence: Optional[float] = None


class ABRecordRequest(BaseModel):
    model_version: str = Field(..., min_length=1)
    prediction: int
    actual: Optional[int] = None
