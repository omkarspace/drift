"""
Data validation for reflection inputs.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, validator, field_validator
from datetime import datetime


class PredictionInput(BaseModel):
    """Prediction data validation."""
    class Config:
        extra = "allow"
    
    @field_validator("*", mode="before")
    def convert_to_json_string(cls, v):
        """Ensure nested dicts are stored as JSON strings."""
        if isinstance(v, dict):
            import json
            return json.dumps(v)
        return v


class FeaturesInput(BaseModel):
    """Features data validation."""
    class Config:
        extra = "allow"
    
    @field_validator("*", mode="before")
    def convert_to_json_string(cls, v):
        if isinstance(v, dict):
            import json
            return json.dumps(v)
        return v


class ReflectionInput(BaseModel):
    """Reflection input validation."""
    model_id: str
    prediction: Dict[str, Any]
    features: Dict[str, Any]
    actual: Optional[Dict[str, Any]] = None
    timestamp: Optional[str] = None
    latency_ms: Optional[float] = None
    
    @field_validator("model_id")
    def validate_model_id(cls, v):
        if not v or len(v) < 3:
            raise ValueError("model_id must be at least 3 characters")
        if not v.startswith(("model_", "test_", "dev_")):
            # Allow any alphanumeric with hyphens/underscores
            import re
            if not re.match(r"^[\w-]+$", v):
                raise ValueError("model_id contains invalid characters")
        return v
    
    @field_validator("latency_ms")
    def validate_latency(cls, v):
        if v is not None and (v < 0 or v > 60000):
            raise ValueError("latency_ms must be between 0 and 60000")
        return v
    
    @field_validator("timestamp")
    def validate_timestamp(cls, v):
        if v is None:
            return datetime.now().isoformat()
        
        # Validate ISO format
        try:
            datetime.fromisoformat(v.replace("Z", "+00:00"))
        except ValueError:
            raise ValueError("timestamp must be ISO 8601 format")
        return v


class BatchReflectionInput(BaseModel):
    """Batch reflection input validation."""
    reflections: List[ReflectionInput]
    
    @field_validator("reflections")
    def validate_batch_size(cls, v):
        if not v:
            raise ValueError("reflections list cannot be empty")
        if len(v) > 1000:
            raise ValueError("batch size cannot exceed 1000")
        return v


class ModelInput(BaseModel):
    """Model input validation."""
    name: str
    type: str
    framework: str
    description: Optional[str] = None
    
    @field_validator("name")
    def validate_name(cls, v):
        if len(v) < 1 or len(v) > 100:
            raise ValueError("name must be between 1 and 100 characters")
        return v.strip()
    
    @field_validator("type")
    def validate_type(cls, v):
        valid_types = [
            "Classification",
            "Regression",
            "Ranking",
            "NLP",
            "Object Detection",
            "Recommendation",
            "Time Series",
            "Other"
        ]
        if v not in valid_types:
            raise ValueError(f"type must be one of: {', '.join(valid_types)}")
        return v
    
    @field_validator("framework")
    def validate_framework(cls, v):
        valid_frameworks = [
            "sklearn",
            "xgboost",
            "lightgbm",
            "pytorch",
            "tensorflow",
            "transformers",
            "keras",
            "custom",
            "other"
        ]
        if v.lower() not in valid_frameworks:
            raise ValueError(f"framework must be one of: {', '.join(valid_frameworks)}")
        return v.lower()


class AlertInput(BaseModel):
    """Alert input validation."""
    model_id: str
    type: str
    severity: str
    message: str
    
    @field_validator("type")
    def validate_type(cls, v):
        valid_types = [
            "drift_detected",
            "model_degraded",
            "accuracy_drop",
            "latency_spike",
            "error_rate_high",
            "data_quality_issue"
        ]
        if v not in valid_types:
            raise ValueError(f"type must be one of: {', '.join(valid_types)}")
        return v
    
    @field_validator("severity")
    def validate_severity(cls, v):
        valid_severities = ["info", "warning", "critical"]
        if v not in valid_severities:
            raise ValueError(f"severity must be one of: {', '.join(valid_severities)}")
        return v
    
    @field_validator("message")
    def validate_message(cls, v):
        if len(v) < 1 or len(v) > 500:
            raise ValueError("message must be between 1 and 500 characters")
        return v.strip()


def validate_features(features: Dict[str, Any], model_type: str) -> List[str]:
    """Validate features based on model type."""
    warnings = []
    
    if model_type == "Classification":
        if not features:
            warnings.append("No features provided for classification model")
    
    # Check for null values
    null_count = sum(1 for v in features.values() if v is None)
    if null_count > 0:
        warnings.append(f"{null_count} features have null values")
    
    # Check for extremely large values
    for key, value in features.items():
        if isinstance(value, (int, float)):
            if abs(value) > 1e10:
                warnings.append(f"Feature '{key}' has extremely large value")
    
    return warnings


def validate_prediction(prediction: Dict[str, Any]) -> List[str]:
    """Validate prediction data."""
    warnings = []
    
    # Check for probability values
    for key, value in prediction.items():
        if isinstance(value, float) and 0 <= value <= 1:
            if key not in ["probability", "score", "confidence"]:
                warnings.append(f"Float value in '{key}' looks like a probability")
    
    return warnings