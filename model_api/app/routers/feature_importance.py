"""
Feature importance API endpoints.
"""

import logging
from typing import Optional
from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/features", tags=["Features"])


class FeatureAnalysisRequest(BaseModel):
    """Request for feature analysis."""
    model_id: str
    current_sample_size: int = Field(default=100, ge=10, le=1000)
    baseline_sample_size: int = Field(default=1000, ge=100, le=10000)


class FeatureDrift(BaseModel):
    """Feature drift information."""
    feature: str
    zscore: float
    current_mean: float
    baseline_mean: float
    importance: float


class FeatureAnalysisResponse(BaseModel):
    """Feature analysis response."""
    model_id: str
    top_features: list
    significant_drifts: list
    total_features_analyzed: int


@router.post("/analyze", response_model=FeatureAnalysisResponse)
async def analyze_feature_drift(
    request: FeatureAnalysisRequest,
    workspace_id: str = Query("default")
):
    """Analyze feature-level drift."""
    from app.services.feature_importance import analyze_feature_drift
    
    # In production, fetch from database
    current_reflections = []
    baseline_reflections = []
    
    result = analyze_feature_drift(current_reflections, baseline_reflections)
    
    return FeatureAnalysisResponse(
        model_id=request.model_id,
        **result
    )


@router.get("/importance/{model_id}")
async def get_feature_importance(
    model_id: str,
    sample_size: int = Query(1000, ge=100, le=10000),
    workspace_id: str = Query("default")
):
    """Get feature importance scores."""
    from app.services.feature_importance import FeatureImportance
    
    # Fetch sample reflections
    reflections = []
    
    analyzer = FeatureImportance()
    importance = analyzer.calculate_from_reflections(reflections)
    
    return {
        "model_id": model_id,
        "importance": importance,
        "sample_size": len(reflections)
    }


@router.get("/{model_id}/drift")
async def get_feature_drift(
    model_id: str,
    baseline_days: int = Query(7, ge=1, le=30),
    current_window: int = Query(100, ge=10, le=1000),
    workspace_id: str = Query("default")
):
    """Get drift breakdown by feature."""
    # In production, query database
    
    return {
        "model_id": model_id,
        "feature_drifts": [],
        "summary": {
            "total_features": 0,
            "features_with_drift": 0,
            "highest_impact": None
        }
    }