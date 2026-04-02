import logging

from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Optional, Dict, Any, List

logger = logging.getLogger(__name__)


class PredictRequest(BaseModel):
    """Enhanced prediction request with robust validation"""
    sepal_length: float = Field(..., description="Sepal length (cm)", ge=0, le=15)
    sepal_width: float = Field(..., description="Sepal width (cm)", ge=0, le=15)
    petal_length: float = Field(..., description="Petal length (cm)", ge=0, le=25)
    petal_width: float = Field(..., description="Petal width (cm)", ge=0, le=15)

    @field_validator('sepal_length', 'sepal_width', 'petal_length', 'petal_width')
    @classmethod
    def validate_positive(cls, v: float) -> float:
        if v < 0:
            raise ValueError('Value must be positive')
        return v

    @model_validator(mode='after')
    def validate_iris_range(self):
        """Validate that values are within Iris dataset reasonable range"""
        # Sepal: 4.3-7.9 cm length, 2.0-4.4 cm width
        # Petal: 1.0-6.9 cm length, 0.1-2.5 cm width
        # Allow some tolerance for edge cases
        warnings = []
        if self.sepal_length < 4.0 or self.sepal_length > 8.0:
            warnings.append("sepal_length outside typical Iris range")
        if self.sepal_width < 1.5 or self.sepal_width > 5.0:
            warnings.append("sepal_width outside typical Iris range")
        if warnings:
            logger.warning("unusual_input_values: %s", warnings)
        return self

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "sepal_length": 5.1,
                    "sepal_width": 3.5,
                    "petal_length": 1.4,
                    "petal_width": 0.2
                }
            ]
        }
    }


class FeedbackRequest(BaseModel):
    """Enhanced feedback request with validation"""
    prediction_id: str = Field(..., min_length=1, max_length=100, description="UUID of the prediction")
    actual: int = Field(..., ge=0, le=2, description="Actual class (0, 1, or 2)")

    @field_validator('prediction_id')
    @classmethod
    def validate_uuid_format(cls, v: str) -> str:
        # Basic UUID validation
        if len(v) < 10:
            raise ValueError('Invalid prediction_id format')
        return v

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "prediction_id": "550e8400-e29b-41d4-a716-446655440000",
                    "actual": 0
                }
            ]
        }
    }


class PredictionResponse(BaseModel):
    """Standardized prediction response"""
    prediction_id: str
    prediction: int
    confidence: Optional[float] = None
    request_id: str
    timestamp: str
    processing_time_ms: float


class HealthResponse(BaseModel):
    model_config = {'protected_namespaces': ()}
    status: str
    version: str
    model_version: str
    model_loaded: bool
    timestamp: str
    database_connected: bool = False
    cache_connected: bool = False


class ModelInfoResponse(BaseModel):
    model_config = {'protected_namespaces': ()}
    model_type: str
    model_version: str
    api_version: str
    build_date: str
    features: List[Dict[str, str]]
    classes: List[str]
    metrics: Dict[str, Any]
    rate_limiting_enabled: bool
    auth_enabled: bool


class ErrorResponse(BaseModel):
    """Standardized error response"""
    error: str
    detail: str
    request_id: str
    timestamp: str
    path: str
