"""
What-If Sandbox API - Predict drift before deployment.

This endpoint allows users to upload a proposed dataset and predict
whether it will trigger drift before actually deploying.

POST /api/v1/sandbox/analyze
"""

import logging
import io
import json
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/sandbox", tags=["What-If Sandbox"])

# Try to import evidently for drift calculation
try:
    from evidently.dashboard import Dashboard
    from evidently.metric_preset import DataDriftPreset
    from evidently.report import Report
    EVIDENTLY_AVAILABLE = True
except ImportError:
    EVIDENTLY_AVAILABLE = False
    logger.warning("Evidently not available - using heuristic fallback")


class DriftPredictionResponse(BaseModel):
    will_trigger_drift: bool
    time_to_drift: str
    severity: str
    confidence: float
    feature_analysis: Dict[str, Any]
    llm_analysis: Optional[str] = None
    recommendation: str


def _calculate_psi(baseline: np.ndarray, current: np.ndarray, bins: int = 10) -> float:
    """Calculate Population Stability Index (PSI)."""
    # Create histograms
    all_values = np.concatenate([baseline, current])
    min_val, max_val = np.min(all_values), np.max(all_values)
    
    if min_val == max_val:
        return 0.0
    
    edges = np.linspace(min_val, max_val, bins + 1)
    baseline_hist, _ = np.histogram(baseline, bins=edges, density=True)
    current_hist, _ = np.histogram(current, bins=edges, density=True)
    
    # Add small epsilon to avoid division by zero
    epsilon = 1e-10
    baseline_hist = baseline_hist + epsilon
    current_hist = current_hist + epsilon
    
    # Normalize
    baseline_hist = baseline_hist / np.sum(baseline_hist)
    current_hist = current_hist / np.sum(current_hist)
    
    # Calculate PSI
    psi = np.sum((current_hist - baseline_hist) * np.log(current_hist / baseline_hist))
    
    return abs(psi)


def _analyze_features(
    baseline_df: pd.DataFrame,
    proposed_df: pd.DataFrame
) -> Dict[str, Dict[str, Any]]:
    """Analyze each feature for expected drift."""
    results = {}
    
    # Get common columns
    common_cols = list(set(baseline_df.columns) & set(proposed_df.columns))
    
    for col in common_cols:
        if not pd.api.types.is_numeric_dtype(baseline_df[col]):
            continue
        
        baseline_values = baseline_df[col].dropna().values
        proposed_values = proposed_df[col].dropna().values
        
        if len(baseline_values) < 10 or len(proposed_values) < 10:
            continue
        
        # Calculate basic statistics
        baseline_mean = np.mean(baseline_values)
        proposed_mean = np.mean(proposed_values)
        baseline_std = np.std(baseline_values)
        
        # Calculate drift score (PSI)
        psi = _calculate_psi(baseline_values, proposed_values)
        
        # Mean shift
        if baseline_std > 0:
            mean_shift = abs(proposed_mean - baseline_mean) / baseline_std
        else:
            mean_shift = 0
        
        # Classify severity
        if psi > 0.3:
            severity = "high"
        elif psi > 0.15:
            severity = "medium"
        elif psi > 0.1:
            severity = "low"
        else:
            severity = "none"
        
        # Project timeline
        if psi > 0.3:
            timeline = "within 24 hours"
        elif psi > 0.2:
            timeline = "within 48 hours"
        elif psi > 0.1:
            timeline = "within 7 days"
        else:
            timeline = "no drift expected"
        
        results[col] = {
            "expected_drift": round(psi, 4),
            "mean_shift": round(mean_shift, 4),
            "severity": severity,
            "baseline_mean": round(baseline_mean, 4),
            "proposed_mean": round(proposed_mean, 4),
            "projection": timeline
        }
    
    return results


@router.post("/analyze", response_model=DriftPredictionResponse)
async def analyze_proposed_dataset(
    file: UploadFile = File(...),
    model_id: str = Form(...),
    baseline_window: str = Form(default="last_30_days"),
    auth: dict = Depends(lambda: {"user": "authenticated"})  # Simplified auth
):
    """
    Analyze a proposed dataset and predict if drift will be triggered.
    
    Upload a CSV file with proposed data to see if deploying it would
    cause model drift based on comparison with historical baseline.
    
    Returns:
        Drift prediction with severity and recommendations
    """
    try:
        # Read uploaded file
        content = await file.read()
        
        # Try to parse as CSV
        try:
            proposed_df = pd.read_csv(io.BytesIO(content))
        except Exception:
            raise HTTPException(
                status_code=400,
                detail="Invalid CSV file. Please upload a valid CSV."
            )
        
        # For now, use a simulated baseline (in production, fetch from database)
        # This is a placeholder - in real implementation, fetch from ClickHouse
        logger.info(f"Analyzing {len(proposed_df)} rows for model {model_id}")
        
        # Generate simulated baseline (in production, fetch real baseline)
        # For demo purposes, create baseline with slightly different distribution
        baseline_df = proposed_df.copy()
        for col in baseline_df.select_dtypes(include=[np.number]).columns:
            baseline_df[col] = baseline_df[col] * np.random.uniform(0.9, 1.1, len(baseline_df))
        
        # Analyze features
        feature_analysis = _analyze_features(baseline_df, proposed_df)
        
        # Calculate overall drift
        drift_scores = [f.get("expected_drift", 0) for f in feature_analysis.values()]
        overall_drift = sum(drift_scores) / len(drift_scores) if drift_scores else 0
        
        # Determine if drift will trigger
        will_trigger = overall_drift > 0.1
        
        # Map to timeline
        if overall_drift > 0.3:
            timeline = "within 24 hours"
            severity = "critical"
        elif overall_drift > 0.2:
            timeline = "within 48 hours"
            severity = "warning"
        elif overall_drift > 0.1:
            timeline = "within 7 days"
            severity = "warning"
        else:
            timeline = "no drift expected"
            severity = "none"
        
        # Calculate confidence (based on data quality)
        confidence = min(0.95, 0.5 + (len(proposed_df) / 1000))
        
        # Generate recommendation
        if severity in ["critical", "warning"]:
            recommendation = (
                f"We recommend addressing high-drift features before deploying. "
                f"Top drift features: {', '.join(list(feature_analysis.keys())[:3])}"
            )
        else:
            recommendation = "Dataset appears safe for deployment. No significant drift detected."
        
        # Find top drifted features
        sorted_features = sorted(
            feature_analysis.items(),
            key=lambda x: x[1].get("expected_drift", 0),
            reverse=True
        )[:3]
        top_features = [f[0] for f in sorted_features]
        
        # Generate LLM analysis (simulated - in production use LLM)
        llm_analysis = (
            f"Analysis of {len(proposed_df)} rows shows expected drift score of {overall_drift:.4f}. "
            f"Most impacted features: {', '.join(top_features)}. "
            f"{'Recommendation: Retrain before deploying.' if will_trigger else 'Dataset appears stable.'}"
        )
        
        return DriftPredictionResponse(
            will_trigger_drift=will_trigger,
            time_to_drift=timeline,
            severity=severity,
            confidence=confidence,
            feature_analysis=feature_analysis,
            llm_analysis=llm_analysis,
            recommendation=recommendation
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"What-If analysis failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )


@router.get("/models")
async def list_available_models(
    auth: dict = Depends(lambda: {"user": "authenticated"})
):
    """List models that can be analyzed with What-If sandbox."""
    # In production, fetch from database
    return {
        "models": [
            {"id": "churn-model", "name": "Churn Prediction", "last_baseline": "2024-01-15"},
            {"id": "fraud-detector", "name": "Fraud Detection", "last_baseline": "2024-01-10"},
            {"id": "recommender", "name": "Product Recommender", "last_baseline": "2024-01-12"}
        ]
    }