"""
Production Celery Worker for Darpan.

Fixes all P0/P1 worker design flaws:
- Reads broker/backend/DB URLs from app.core.config.get_settings()
- Reuses DatabaseManager's pooled engine (zero per-task create_engine leaks)
- Uses DriftService (PSI + KS-test) over bounded sliding time windows
- Uses SQL aggregates (COUNT/AVG) instead of unbounded .all() RAM loads
- Uses UUIDv4 IDs + idempotency in batch ingestion
- Delivers webhooks with HMAC-SHA256 + X-Darpan-Timestamp replay protection,
  exponential backoff retries, and dead-letter logging
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from celery import Celery
from sqlalchemy import func

from app.core.config import get_settings
from app.db.database import DatabaseManager
from app.models.database import Model, Reflection, Webhook
from app.services.drift import AlertService, DriftService

logger = logging.getLogger(__name__)
_settings = get_settings()

celery_app = Celery(
    "darpan_worker",
    broker=_settings.redis.url,
    backend=_settings.redis.url,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_time_limit=300,
    task_soft_time_limit=240,
)

MAX_DRIFT_WINDOW_ROWS = 10_000


def _extract_numeric_features(rows: List[Any]) -> Dict[str, List[float]]:
    """Extract numeric feature distributions from ORM reflection rows."""
    by_feature: Dict[str, List[float]] = {}
    for row in rows:
        feats = getattr(row, "features", None) or {}
        if not isinstance(feats, dict):
            continue
        for key, value in feats.items():
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                by_feature.setdefault(key, []).append(float(value))
    return by_feature


def compute_windowed_drift(
    baseline_rows: List[Any], current_rows: List[Any]
) -> Dict[str, Any]:
    """Compute per-feature PSI/KS and aggregate drift score across two bounded windows."""
    base_features = _extract_numeric_features(baseline_rows)
    curr_features = _extract_numeric_features(current_rows)

    feature_scores: Dict[str, Dict[str, Any]] = {}
    max_psi = 0.0

    for feature, base_vals in base_features.items():
        curr_vals = curr_features.get(feature)
        if not curr_vals or len(base_vals) < 5 or len(curr_vals) < 5:
            continue
        psi = DriftService.calculate_population_stability_index(base_vals, curr_vals)
        ks = DriftService.calculate_ks_statistic(base_vals, curr_vals)
        severity = DriftService.classify_drift_severity(psi)
        feature_scores[feature] = {"psi": psi, "ks": ks, "severity": severity}
        if psi > max_psi:
            max_psi = psi

    return {
        "drift_score": round(max_psi, 6),
        "severity": AlertService.determine_severity(max_psi),
        "feature_count": len(feature_scores),
        "features": feature_scores,
    }


@celery_app.task(name="calculate_drift", bind=True, max_retries=3, retry_backoff=True)
def calculate_drift(
    self, model_id: str, recent_hours: int = 24, baseline_days: int = 7
) -> Dict[str, Any]:
    """Calculate windowed statistical drift (PSI + KS) for a model."""
    now = datetime.now(timezone.utc)
    recent_cutoff = now - timedelta(hours=recent_hours)
    baseline_start = recent_cutoff - timedelta(days=baseline_days)

    try:
        with DatabaseManager.get_session() as session:
            current_rows = (
                session.query(Reflection)
                .filter(
                    Reflection.model_id == model_id,
                    Reflection.timestamp >= recent_cutoff,
                )
                .order_by(Reflection.timestamp.desc())
                .limit(MAX_DRIFT_WINDOW_ROWS)
                .all()
            )
            baseline_rows = (
                session.query(Reflection)
                .filter(
                    Reflection.model_id == model_id,
                    Reflection.timestamp >= baseline_start,
                    Reflection.timestamp < recent_cutoff,
                )
                .order_by(Reflection.timestamp.desc())
                .limit(MAX_DRIFT_WINDOW_ROWS)
                .all()
            )

            if len(current_rows) < 10 or len(baseline_rows) < 10:
                return {
                    "status": "insufficient_data",
                    "model_id": model_id,
                    "current_samples": len(current_rows),
                    "baseline_samples": len(baseline_rows),
                }

            report = compute_windowed_drift(baseline_rows, current_rows)

            model = session.query(Model).filter_by(id=model_id).first()
            if model:
                model.drift_score = report["drift_score"]
                model.last_checked = now

            return {
                "model_id": model_id,
                **report,
                "timestamp": now.isoformat(),
            }
    except Exception as exc:
        logger.exception("Error calculating drift for model=%s: %s", model_id, exc)
        raise self.retry(exc=exc)


@celery_app.task(name="batch_reflections", bind=True, max_retries=3, retry_backoff=True)
def process_batch_reflections(self, reflections: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Persist a batch of schema-agnostic prediction events with UUIDv4 IDs."""
    processed = 0
    failed = 0
    now = datetime.now(timezone.utc)

    try:
        with DatabaseManager.get_session() as session:
            for ref_data in reflections:
                try:
                    event_id = str(ref_data.get("event_id") or f"evt_{uuid.uuid4().hex}")
                    reflection = Reflection(
                        id=event_id,
                        model_id=str(ref_data["model_id"]),
                        prediction=ref_data.get("prediction"),
                        features=ref_data.get("features") or {},
                        actual=ref_data.get("actual"),
                        timestamp=now,
                        latency_ms=ref_data.get("latency_ms", 0.0),
                    )
                    session.merge(reflection)
                    processed += 1
                except Exception as item_exc:
                    logger.warning("Skipping invalid batch event: %s", item_exc)
                    failed += 1

        return {
            "processed": processed,
            "failed": failed,
            "timestamp": now.isoformat(),
        }
    except Exception as exc:
        logger.exception("Error processing batch reflections: %s", exc)
        raise self.retry(exc=exc)


@celery_app.task(name="cleanup_old_data")
def cleanup_old_data(days: int = 90) -> Dict[str, Any]:
    """Delete expired reflections older than `days`."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    with DatabaseManager.get_session() as session:
        deleted = (
            session.query(Reflection)
            .filter(Reflection.timestamp < cutoff)
            .delete(synchronize_session=False)
        )
    logger.info("Deleted %d reflections older than %s", deleted, cutoff.isoformat())
    return {"deleted": deleted, "cutoff_date": cutoff.isoformat()}


@celery_app.task(
    name="send_webhook",
    bind=True,
    max_retries=5,
    retry_backoff=True,
    retry_backoff_max=300,
    retry_jitter=True,
)
def send_webhook(
    self, webhook_id: str, event: str, payload: Dict[str, Any]
) -> Dict[str, Any]:
    """Deliver webhook with HMAC-SHA256 + timestamp header, exponential backoff, and DLQ logging."""
    import httpx

    with DatabaseManager.get_session() as session:
        webhook = session.query(Webhook).filter_by(id=webhook_id).first()
        if not webhook or not webhook.enabled:
            return {"status": "skipped", "reason": "Webhook not found or disabled"}

        url = webhook.url
        secret = webhook.secret

    timestamp = str(int(time.time()))
    body = json.dumps({"event": event, "timestamp": timestamp, "data": payload}, sort_keys=True)
    headers = {
        "Content-Type": "application/json",
        "X-Darpan-Event": event,
        "X-Darpan-Timestamp": timestamp,
    }
    if secret:
        signing_input = f"{timestamp}.{body}".encode("utf-8")
        signature = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).hexdigest()
        headers["X-Darpan-Signature"] = f"t={timestamp},v1={signature}"

    try:
        response = httpx.post(url, content=body, headers=headers, timeout=10.0)
        if response.status_code >= 500 or response.status_code == 429:
            raise httpx.HTTPStatusError(
                f"Transient webhook failure: HTTP {response.status_code}",
                request=response.request,
                response=response,
            )

        with DatabaseManager.get_session() as session:
            wh = session.query(Webhook).filter_by(id=webhook_id).first()
            if wh:
                wh.last_triggered = datetime.now(timezone.utc)
                wh.failure_count = 0 if response.status_code < 400 else (wh.failure_count or 0) + 1

        return {
            "webhook_id": webhook_id,
            "status_code": response.status_code,
            "success": response.status_code < 400,
        }
    except Exception as exc:
        if self.request.retries >= self.max_retries:
            logger.error(
                "WEBHOOK_DLQ: Exhausted %d retries for webhook=%s event=%s error=%s",
                self.max_retries,
                webhook_id,
                event,
                exc,
            )
            with DatabaseManager.get_session() as session:
                wh = session.query(Webhook).filter_by(id=webhook_id).first()
                if wh:
                    wh.failure_count = (wh.failure_count or 0) + 1
            return {"webhook_id": webhook_id, "success": False, "dead_lettered": True, "error": str(exc)}
        raise self.retry(exc=exc)


@celery_app.task(name="aggregate_metrics")
def aggregate_metrics(model_id: str, window_hours: int = 24) -> Dict[str, Any]:
    """Aggregate model volume and latency in SQL (O(1) worker RAM)."""
    now = datetime.now(timezone.utc)
    since = now - timedelta(hours=window_hours)

    with DatabaseManager.get_session() as session:
        total, avg_latency = (
            session.query(func.count(Reflection.id), func.avg(Reflection.latency_ms))
            .filter(
                Reflection.model_id == model_id,
                Reflection.timestamp >= since,
            )
            .one()
        )

    return {
        "model_id": model_id,
        "window_hours": window_hours,
        "total_reflections": int(total or 0),
        "avg_latency_ms": round(float(avg_latency or 0.0), 2),
        "timestamp": now.isoformat(),
    }


@celery_app.task(name="hourly_health_check")
def hourly_health_check() -> Dict[str, Any]:
    """Schedule windowed drift calculations across registered models."""
    with DatabaseManager.get_session() as session:
        model_ids = [row[0] for row in session.query(Model.id).all()]

    for mid in model_ids:
        calculate_drift.delay(mid)

    return {"scheduled": len(model_ids)}


celery_app.conf.beat_schedule = {
    "hourly-drift-check": {
        "task": "hourly_health_check",
        "schedule": 3600.0,
    },
    "daily-cleanup": {
        "task": "cleanup_old_data",
        "schedule": 86400.0,
    },
}


if __name__ == "__main__":
    celery_app.start()
