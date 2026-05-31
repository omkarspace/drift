"""
Background worker for async tasks.
"""

import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any

from celery import Celery
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models.database import Reflection, Model, Webhook

logger = logging.getLogger(__name__)

# Celery app
celery_app = Celery(
    "darpan_worker",
    broker="redis://localhost:6379/0",
    backend="redis://localhost:6379/1"
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,  # 5 minutes max
    task_soft_time_limit=240,  # Soft limit at 4 minutes
)


# Database session
def get_session():
    """Get database session."""
    engine = create_engine("postgresql://postgres:postgres@localhost:5432/mlmonitoring")
    Session = sessionmaker(bind=engine)
    return Session()


@celery_app.task(name="calculate_drift")
def calculate_drift(model_id: str) -> Dict[str, Any]:
    """Calculate drift for a model."""
    session = get_session()
    
    try:
        from app.services.drift import DriftDetector
        
        detector = DriftDetector()
        reflections = session.query(Reflection).filter_by(model_id=model_id).all()
        
        if len(reflections) < 10:
            return {"error": "Insufficient data", "model_id": model_id}
        
        drift_score = detector.calculate(reflections)
        
        # Update model
        model = session.query(Model).filter_by(id=model_id).first()
        if model:
            model.drift_score = drift_score
            model.last_checked = datetime.now()
            session.commit()
        
        return {
            "model_id": model_id,
            "drift_score": drift_score,
            "timestamp": datetime.now().isoformat()
        }
    
    except Exception as e:
        logger.error(f"Error calculating drift: {e}")
        return {"error": str(e)}
    finally:
        session.close()


@celery_app.task(name="batch_reflections")
def process_batch_reflections(reflections: List[Dict]) -> Dict[str, Any]:
    """Process a batch of reflections."""
    session = get_session()
    
    processed = 0
    failed = 0
    
    try:
        for ref_data in reflections:
            try:
                reflection = Reflection(
                    id=f"ref_{datetime.now().timestamp()}",
                    model_id=ref_data["model_id"],
                    prediction=ref_data["prediction"],
                    features=ref_data.get("features", {}),
                    actual=ref_data.get("actual"),
                    timestamp=datetime.now(),
                    latency_ms=ref_data.get("latency_ms", 0)
                )
                session.add(reflection)
                processed += 1
            except Exception:
                failed += 1
        
        session.commit()
        
        return {
            "processed": processed,
            "failed": failed,
            "timestamp": datetime.now().isoformat()
        }
    
    except Exception as e:
        logger.error(f"Error processing batch: {e}")
        session.rollback()
        return {"error": str(e)}
    finally:
        session.close()


@celery_app.task(name="cleanup_old_data")
def cleanup_old_data(days: int = 90) -> Dict[str, Any]:
    """Clean up old reflection data."""
    session = get_session()
    
    try:
        cutoff = datetime.now() - timedelta(days=days)
        
        deleted = session.query(Reflection).filter(
            Reflection.timestamp < cutoff
        ).delete()
        
        session.commit()
        
        logger.info(f"Deleted {deleted} old reflections")
        
        return {
            "deleted": deleted,
            "cutoff_date": cutoff.isoformat()
        }
    
    except Exception as e:
        logger.error(f"Error cleaning up: {e}")
        return {"error": str(e)}
    finally:
        session.close()


@celery_app.task(name="send_webhook")
def send_webhook(webhook_id: str, event: str, payload: Dict) -> Dict[str, Any]:
    """Send webhook notification."""
    session = get_session()
    
    try:
        webhook = session.query(Webhook).filter_by(id=webhook_id).first()
        
        if not webhook or not webhook.enabled:
            return {"error": "Webhook not found or disabled"}
        
        import httpx
        import hmac
        import hashlib
        import json
        
        headers = {"Content-Type": "application/json"}
        
        if webhook.secret:
            body = json.dumps(payload)
            signature = hmac.new(
                webhook.secret.encode(),
                body.encode(),
                hashlib.sha256
            ).hexdigest()
            headers["X-Darpan-Signature"] = f"sha256={signature}"
        
        response = httpx.post(webhook.url, json=payload, headers=headers, timeout=10.0)
        
        webhook.last_triggered = datetime.now()
        
        if response.status_code >= 400:
            webhook.failure_count += 1
        else:
            webhook.failure_count = 0
        
        session.commit()
        
        return {
            "webhook_id": webhook_id,
            "status_code": response.status_code,
            "success": response.status_code < 400
        }
    
    except Exception as e:
        logger.error(f"Error sending webhook: {e}")
        return {"error": str(e)}
    finally:
        session.close()


@celery_app.task(name="aggregate_metrics")
def aggregate_metrics(model_id: str) -> Dict[str, Any]:
    """Aggregate model metrics."""
    session = get_session()
    
    try:
        reflections = session.query(Reflection).filter_by(model_id=model_id).all()
        
        if not reflections:
            return {"error": "No data", "model_id": model_id}
        
        latencies = [r.latency_ms for r in reflections if r.latency_ms]
        avg_latency = sum(latencies) / len(latencies) if latencies else 0
        
        return {
            "model_id": model_id,
            "total_reflections": len(reflections),
            "avg_latency_ms": round(avg_latency, 2),
            "timestamp": datetime.now().isoformat()
        }
    
    finally:
        session.close()


# Periodic tasks
@celery_app.task(name="hourly_health_check")
def hourly_health_check():
    """Run hourly health checks on all models."""
    session = get_session()
    
    models = session.query(Model).all()
    results = []
    
    for model in models:
        result = calculate_drift.delay(model.id)
        results.append({"model_id": model.id, "task_id": result.id})
    
    session.close()
    
    return {"scheduled": len(results)}


# Celery beat schedule
celery_app.conf.beat_schedule = {
    "hourly-drift-check": {
        "task": "hourly_health_check",
        "schedule": 3600.0,  # Every hour
    },
    "daily-cleanup": {
        "task": "cleanup_old_data",
        "schedule": 86400.0,  # Every day
    },
}


if __name__ == "__main__":
    celery_app.start()