"""
Celery Tasks for Background Reflection Detection (Darpan दर्पण)
============================================================

This module provides asynchronous reflection detection tasks that run
in the background to avoid blocking the FastAPI event loop.

Usage:
    # Start Celery worker:
    celery -A monitoring.celery_tasks worker --loglevel=info
    
    # Run a task:
    from monitoring.celery_tasks import run_reflection_detection
    result = run_reflection_detection.delay(model_name, production_data_path, reference_data_path)

Architecture:
    - Celery worker processes heavy computations
    - Results stored in Redis with TTL
    - FastAPI polls for results via task ID
    - Alerts triggered on reflection detection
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
    "reflection_detection",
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
class ReflectionDetectionResult:
    """Result of reflection detection task"""
    task_id: str
    model_name: str
    timestamp: str
    overall_reflection_detected: bool
    mirror_score: float
    feature_results: List[Dict[str, Any]]
    recommendations: List[str]
    processing_time_seconds: float
    status: str  # "completed", "failed", "pending"
    tenant_id: Optional[str] = None


@app.task(bind=True, name="reflection_detection.run")
def run_reflection_detection(
    self,
    model_name: str,
    production_data_path: str,
    reference_data_path: str,
    config: Optional[Dict[str, Any]] = None,
    tenant_id: Optional[str] = None
) -> Dict[str, Any]:
    """
    Run reflection detection in background.
    
    This task:
    1. Loads production and reference data
    2. Runs multiple reflection detection algorithms
    3. Stores results in Redis
    4. Triggers alerts if reflection detected
    
    Args:
        model_name: Name of the model to check
        production_data_path: Path to production data (CSV or DataFrame)
        reference_data_path: Path to reference data
        config: Optional configuration overrides
        
    Returns:
        ReflectionDetectionResult as dict
    """
    start_time = datetime.now()
    task_id = self.request.id
    
    logger.info(f"Starting drift detection task {task_id} for model {model_name}")
    
    try:
        # Import here to avoid blocking at startup
        from monitoring.reflection_detector import (
            MultiTestReflectionDetector,
            FeatureType
        )
        
        # Load data
        logger.info(f"Loading production data from {production_data_path}")
        production_df = _load_data(production_data_path)
        
        logger.info(f"Loading reference data from {reference_data_path}")
        reference_df = _load_data(reference_data_path)
        
        # Configure reflection detection
        reflection_config = config or {}
        detector = MultiTestReflectionDetector(
            numeric_threshold=reflection_config.get("threshold", 0.05),
            reflection_percentage_threshold=reflection_config.get("reflection_percentage_threshold", 30.0)
        )
        
        # Run reflection detection
        logger.info("Running reflection detection algorithms...")
        reflection_result = detector.analyze_dataset(
            current_df=production_df,
            reference_df=reference_df
        )
        
        # Generate recommendations
        recommendations = _generate_recommendations(reflection_result)
        
        # Calculate processing time
        processing_time = (datetime.now() - start_time).total_seconds()
        
        # Create result
        now = datetime.now()
        result = ReflectionDetectionResult(
            task_id=task_id,
            model_name=model_name,
            timestamp=now.isoformat(),
            overall_reflection_detected=reflection_result.dataset_level_reflected,
            mirror_score=reflection_result.dataset_reflection_score,
            feature_results=[f.to_dict() for f in reflection_result.feature_results],
            recommendations=recommendations,
            processing_time_seconds=processing_time,
            status="completed",
            tenant_id=tenant_id
        )
        
        # Store result in Redis for API polling and history indexing
        _store_result(task_id, result, score=now.timestamp())
        
        # Trigger alerts if reflection detected
        if result.overall_reflection_detected:
            _trigger_alerts(result)
        
        logger.info(
            f"Reflection detection completed for {model_name}: "
            f"reflection_detected={result.overall_reflection_detected}, "
            f"score={result.mirror_score:.3f}"
        )
        
        return asdict(result)
        
    except Exception as e:
        logger.error(f"Reflection detection failed: {e}", exc_info=True)
        
        # Store error result
        now = datetime.now()
        error_result = ReflectionDetectionResult(
            task_id=task_id,
            model_name=model_name,
            timestamp=now.isoformat(),
            overall_reflection_detected=False,
            mirror_score=0.0,
            feature_results=[],
            recommendations=[f"Error: {str(e)}"],
            processing_time_seconds=(now - start_time).total_seconds(),
            status="failed",
            tenant_id=tenant_id
        )
        
        _store_result(task_id, error_result, score=now.timestamp())
        
        return asdict(error_result)


@app.task(name="reflection_detection.batch")
def run_batch_reflection_detection(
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
        task = run_reflection_detection.delay(
            model_name=model_config["name"],
            production_data_path=model_config["production_path"],
            reference_data_path=model_config["reference_path"],
            config=model_config.get("config"),
            tenant_id=model_config.get("tenant_id")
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


def _store_result(task_id: str, result: ReflectionDetectionResult, score: float = None):
    """Store result in Redis and index in model history"""
    import redis
    
    try:
        redis_client = redis.Redis.from_url(CELERY_RESULT_BACKEND)
        
        # 1. Store the full result with TTL
        key = f"darpan:result:{task_id}"
        redis_client.setex(
            key,
            3600 * 24,  # Increase TTL to 24 hours for better history visibility
            json.dumps(asdict(result))
        )
        
        # 2. Add task_id to model history index (Sorted Set)
        # NAMESPACED BY TENANT to prevent cross-tenant visibility
        tenant_prefix = f"tenant:{result.tenant_id}:" if result.tenant_id else ""
        
        if score is None:
            try:
                score = datetime.fromisoformat(result.timestamp).timestamp()
            except Exception:
                score = datetime.now().timestamp()
                
        index_key = f"darpan:{tenant_prefix}history:{result.model_name}"
        redis_client.zadd(index_key, {task_id: score})
        
        # Cap the history at 100 entries per model to prevent memory issues
        redis_client.zremrangebyrank(index_key, 0, -101)
        
    except Exception as e:
        logger.warning(f"Failed to store result in Redis: {e}")


def _trigger_alerts(result: ReflectionDetectionResult):
    """Trigger alerts when reflection shift is detected"""
    # Import alert system
    try:
        from monitoring.alerts import send_alert
        
        alert_message = (
            f"⚠️ REFLECTION SHIFT DETECTED: Model '{result.model_name}'\n"
            f"Reflection Score: {result.reflection_score:.3f}\n"
            f"Features Affected: {len([f for f in result.feature_results if f.get('reflected')])}\n"
            f"Recommendations:\n" + "\n".join(f"  - {r}" for r in result.recommendations)
        )
        
        send_alert(
            title=f"Reflection Alert: {result.model_name}",
            message=alert_message,
            severity="warning" if result.reflection_score < 0.6 else "critical"
        )
    except Exception as e:
        logger.error(f"Failed to trigger alert: {e}")


def _generate_recommendations(reflection_result) -> List[str]:
    """Generate actionable recommendations based on reflection results"""
    recommendations = []
    
    if reflection_result.dataset_reflection_score > 70:
        recommendations.append("URGENT: Consider immediate model re-calibration")
    elif reflection_result.dataset_reflection_score > 50:
        recommendations.append("Schedule model review within 1 week")
    elif reflection_result.dataset_reflection_score > 30:
        recommendations.append("Monitor closely, plan re-calibration soon")
    else:
        recommendations.append("No action required - mirror is clear")
    
    # Check for specific feature issues
    reflected_features = [f for f in reflection_result.feature_results if f.reflected]
    if reflected_features:
        features = ", ".join([f.feature_name for f in reflected_features[:5]])
        recommendations.append(f"Investigate features: {features}")
    
    return recommendations


# ========================
# API Integration
# ========================

def get_task_status(task_id: str) -> Optional[Dict[str, Any]]:
    """Get status of a reflection detection task"""
    import redis
    
    try:
        redis_client = redis.Redis.from_url(CELERY_RESULT_BACKEND)
        key = f"darpan:result:{task_id}"
        result = redis_client.get(key)
        if result:
            return json.loads(result)
    except Exception as e:
        logger.warning(f"Failed to get task status: {e}")
    
    return None


# ========================
# GDPR / Compliance Tasks
# ========================

@app.task(name="compliance.prune_deleted_accounts")
def prune_deleted_accounts():
    """
    Permanently delete accounts that have been soft-deleted for more than 30 days.
    (GDPR Right to Be Forgotten fulfillment)
    """
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        logger.error("DATABASE_URL not set - cannot prune accounts")
        return "DATABASE_URL_MISSING"

    import psycopg2
    conn = None
    try:
        conn = psycopg2.connect(database_url)
        cur = conn.cursor()
        
        # Execute deletion of accounts soft-deleted > 30 days ago
        cur.execute("""
            DELETE FROM users 
            WHERE is_active = FALSE 
            AND deleted_at < NOW() - INTERVAL '30 days'
        """)
        
        deleted_count = cur.rowcount
        conn.commit()
        cur.close()
        
        if deleted_count > 0:
            logger.info(f"Compliance: Permanently pruned {deleted_count} accounts from database.")
        else:
            logger.info("Compliance check: No accounts found for pruning.")
            
        return f"PRUNED_{deleted_count}"
        
    except Exception as e:
        logger.error(f"Compliance pruning failed: {e}")
        return f"ERROR: {str(e)}"
    finally:
        if conn:
            conn.close()


# ========================
# Celery Beat Schedule
# ========================

app.conf.beat_schedule = {
    # Run reflection detection every hour for all monitored models
    "hourly-reflection-check": {
        "task": "reflection_detection.batch",
        "schedule": 3600.0,  # 1 hour
        "args": ([], "hourly")
    },
    
    # Run daily deep analysis
    "daily-reflection-analysis": {
        "task": "reflection_detection.batch",
        "schedule": 86400.0,  # 24 hours
        "args": ([], "daily")
    },

    # GDPR Compliance: Prune soft-deleted accounts every 24 hours
    "daily-compliance-pruning": {
        "task": "compliance.prune_deleted_accounts",
        "schedule": 86400.0,  # 24 hours
        "args": ()
    },
}
