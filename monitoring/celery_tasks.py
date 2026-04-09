"""
Celery Tasks for Background Drift Detection
============================================

This module provides asynchronous drift detection tasks that run
in the background to avoid blocking the FastAPI event loop.

Usage:
    # Start Celery worker:
    celery -A monitoring.celery_tasks worker --loglevel=info
    
    # Run a task:
    from monitoring.celery_tasks import run_drift_detection
    result = run_drift_detection.delay(model_name, production_data_path, reference_data_path)

Architecture:
    - Celery worker processes heavy computations
    - Results stored in Redis with TTL
    - FastAPI polls for results via task ID
    - Alerts triggered on drift detection
"""

import os
import json
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd

# Celery configuration
from celery import Celery

logger = logging.getLogger(__name__)

# Celery app - use Redis as broker and result backend
CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0")
CELERY_RESULT_BACKEND = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")

app = Celery(
    "drift_detection",
    broker=CELERY_BROKER_URL,
    backend=CELERY_RESULT_BACKEND,
    include=["monitoring.celery_tasks"]
)

# Celery configuration
app.conf.update(
    # Task settings
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    
    # Task execution settings
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    task_time_limit=3600,  # 1 hour max
    task_soft_time_limit=3000,  # 50 min soft limit
    
    # Result settings
    result_expires=3600,  # Results expire after 1 hour
    result_persistent=True,
    
    # Worker settings
    worker_prefetch_multiplier=1,  # Don't prefetch tasks
    worker_max_tasks_per_child=50,  # Restart worker after 50 tasks
)


@dataclass
class DriftDetectionResult:
    """Result of drift detection task"""
    task_id: str
    model_name: str
    timestamp: str
    overall_drift_detected: bool
    drift_score: float
    feature_results: List[Dict[str, Any]]
    recommendations: List[str]
    processing_time_seconds: float
    status: str  # "completed", "failed", "pending"


@app.task(bind=True, name="drift_detection.run")
def run_drift_detection(
    self,
    model_name: str,
    production_data_path: str,
    reference_data_path: str,
    config: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Run drift detection in background.
    
    This task:
    1. Loads production and reference data
    2. Runs multiple drift detection algorithms
    3. Stores results in Redis
    4. Triggers alerts if drift detected
    
    Args:
        model_name: Name of the model to check
        production_data_path: Path to production data (CSV or DataFrame)
        reference_data_path: Path to reference data
        config: Optional configuration overrides
        
    Returns:
        DriftDetectionResult as dict
    """
    start_time = datetime.now()
    task_id = self.request.id
    
    logger.info(f"Starting drift detection task {task_id} for model {model_name}")
    
    try:
        # Import here to avoid blocking at startup
        from monitoring.drift_detector import (
            detect_dataset_drift,
            DriftDetectorConfig,
            FeatureType
        )
        
        # Load data
        logger.info(f"Loading production data from {production_data_path}")
        production_df = _load_data(production_data_path)
        
        logger.info(f"Loading reference data from {reference_data_path}")
        reference_df = _load_data(reference_data_path)
        
        # Configure drift detection
        drift_config = config or {}
        detector_config = DriftDetectorConfig(
            detection_threshold=drift_config.get("threshold", 0.3),
            confidence_level=drift_config.get("confidence", 0.95),
            feature_types=drift_config.get("feature_types", {}),
            stat_tests=drift_config.get("stat_tests", ["ks", "wasserstein", "js"])
        )
        
        # Run drift detection
        logger.info("Running drift detection algorithms...")
        drift_result = detect_dataset_drift(
            production_df=production_df,
            reference_df=reference_df,
            config=detector_config
        )
        
        # Generate recommendations
        recommendations = _generate_recommendations(drift_result)
        
        # Calculate processing time
        processing_time = (datetime.now() - start_time).total_seconds()
        
        # Create result
        now = datetime.now()
        result = DriftDetectionResult(
            task_id=task_id,
            model_name=model_name,
            timestamp=now.isoformat(),
            overall_drift_detected=drift_result.drift_detected,
            drift_score=drift_result.overall_score,
            feature_results=[f.to_dict() for f in drift_result.feature_results],
            recommendations=recommendations,
            processing_time_seconds=processing_time,
            status="completed"
        )
        
        # Store result in Redis for API polling and history indexing
        _store_result(task_id, result, score=now.timestamp())
        
        # Trigger alerts if drift detected
        if result.overall_drift_detected:
            _trigger_alerts(result)
        
        logger.info(
            f"Drift detection completed for {model_name}: "
            f"drift_detected={result.overall_drift_detected}, "
            f"score={result.drift_score:.3f}"
        )
        
        return asdict(result)
        
    except Exception as e:
        logger.error(f"Drift detection failed: {e}", exc_info=True)
        
        # Store error result
        now = datetime.now()
        error_result = DriftDetectionResult(
            task_id=task_id,
            model_name=model_name,
            timestamp=now.isoformat(),
            overall_drift_detected=False,
            drift_score=0.0,
            feature_results=[],
            recommendations=[f"Error: {str(e)}"],
            processing_time_seconds=(now - start_time).total_seconds(),
            status="failed"
        )
        
        _store_result(task_id, error_result, score=now.timestamp())
        
        return asdict(error_result)


@app.task(name="drift_detection.batch")
def run_batch_drift_detection(
    models: List[Dict[str, Any]],
    schedule: Optional[str] = "hourly"
) -> List[Dict[str, Any]]:
    """
    Run drift detection for multiple models.
    
    Args:
        models: List of model configurations
        schedule: Schedule type (hourly, daily, weekly)
        
    Returns:
        List of task results
    """
    results = []
    
    for model_config in models:
        task = run_drift_detection.delay(
            model_name=model_config["name"],
            production_data_path=model_config["production_path"],
            reference_data_path=model_config["reference_path"],
            config=model_config.get("config")
        )
        results.append({
            "model": model_config["name"],
            "task_id": task.id,
            "status": "queued"
        })
    
    return results


def _load_data(path: str) -> pd.DataFrame:
    """Load data from path"""
    if path.startswith("s3://"):
        # Load from S3
        import boto3
        bucket, key = path.replace("s3://", "").split("/", 1)
        s3 = boto3.client("s3")
        obj = s3.get_object(Bucket=bucket, Key=key)
        return pd.read_csv(obj["Body"])
    elif path.endswith(".csv"):
        return pd.read_csv(path)
    elif path.endswith(".parquet"):
        return pd.read_parquet(path)
    else:
        raise ValueError(f"Unsupported data format: {path}")


def _store_result(task_id: str, result: DriftDetectionResult, score: float = None):
    """Store result in Redis and index in model history"""
    import redis
    
    try:
        redis_client = redis.Redis.from_url(CELERY_RESULT_BACKEND)
        
        # 1. Store the full result with TTL
        key = f"drift:result:{task_id}"
        redis_client.setex(
            key,
            3600 * 24,  # Increase TTL to 24 hours for better history visibility
            json.dumps(asdict(result))
        )
        
        # 2. Add task_id to model history index (Sorted Set)
        # Score is the timestamp for chronological retrieval
        if score is None:
            try:
                score = datetime.fromisoformat(result.timestamp).timestamp()
            except Exception:
                score = datetime.now().timestamp()
                
        index_key = f"drift:history:{result.model_name}"
        redis_client.zadd(index_key, {task_id: score})
        
        # Cap the history at 100 entries per model to prevent memory issues
        redis_client.zremrangebyrank(index_key, 0, -101)
        
    except Exception as e:
        logger.warning(f"Failed to store result in Redis: {e}")


def _trigger_alerts(result: DriftDetectionResult):
    """Trigger alerts when drift is detected"""
    # Import alert system
    try:
        from monitoring.alerts import send_alert
        
        alert_message = (
            f"⚠️ DRIFT DETECTED: Model '{result.model_name}'\n"
            f"Drift Score: {result.drift_score:.3f}\n"
            f"Features Affected: {len([f for f in result.feature_results if f.get('drifted')])}\n"
            f"Recommendations:\n" + "\n".join(f"  - {r}" for r in result.recommendations)
        )
        
        send_alert(
            title=f"Drift Alert: {result.model_name}",
            message=alert_message,
            severity="warning" if result.drift_score < 0.6 else "critical"
        )
    except Exception as e:
        logger.error(f"Failed to trigger alert: {e}")


def _generate_recommendations(drift_result) -> List[str]:
    """Generate actionable recommendations based on drift results"""
    recommendations = []
    
    if drift_result.overall_score > 0.7:
        recommendations.append("URGENT: Consider immediate model retraining")
    elif drift_result.overall_score > 0.5:
        recommendations.append("Schedule model retraining within 1 week")
    elif drift_result.overall_score > 0.3:
        recommendations.append("Monitor closely, plan retraining soon")
    else:
        recommendations.append("No action required - model performing normally")
    
    # Check for specific feature issues
    drifted_features = [f for f in drift_result.feature_results if f.drifted]
    if drifted_features:
        features = ", ".join([f.feature_name for f in drifted_features[:5]])
        recommendations.append(f"Investigate features: {features}")
    
    return recommendations


# ========================
# API Integration
# ========================

def get_task_status(task_id: str) -> Optional[Dict[str, Any]]:
    """Get status of a drift detection task"""
    import redis
    
    try:
        redis_client = redis.Redis.from_url(CELERY_RESULT_BACKEND)
        key = f"drift:result:{task_id}"
        result = redis_client.get(key)
        if result:
            return json.loads(result)
    except Exception as e:
        logger.warning(f"Failed to get task status: {e}")
    
    return None


# ========================
# Celery Beat Schedule
# ========================

app.conf.beat_schedule = {
    # Run drift detection every hour for all monitored models
    "hourly-drift-check": {
        "task": "drift_detection.batch",
        "schedule": 3600.0,  # 1 hour
        "args": ([], "hourly")
    },
    
    # Run daily deep analysis
    "daily-drift-analysis": {
        "task": "drift_detection.batch",
        "schedule": 86400.0,  # 24 hours
        "args": ([], "daily")
    },
}
