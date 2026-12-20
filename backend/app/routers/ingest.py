"""
Schema-agnostic, non-blocking batch ingestion endpoint (`POST /api/v1/ingest/batch`).

Accepts arbitrary ML or LLM prediction events (JSONB features, predictions,
actuals, metadata), enforces idempotency keys (`event_id`), dispatches storage
asynchronously via Celery or FastAPI BackgroundTasks, and returns 202 Accepted.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, status
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.database import current_tenant_id, save_reflection_to_db
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/ingest", tags=["Ingestion"])


class PredictionEvent(BaseModel):
    """Schema-agnostic telemetry event for any tabular, NLP, CV, or LLM model."""

    event_id: Optional[str] = Field(
        default=None,
        max_length=128,
        description="Client-generated idempotency key (UUID generated if omitted)",
    )
    model_id: str = Field(..., min_length=1, max_length=255)
    features: Dict[str, Any] = Field(default_factory=dict)
    prediction: Any
    actual: Optional[Any] = None
    latency_ms: Optional[float] = Field(default=None, ge=0.0)
    timestamp: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class BatchIngestRequest(BaseModel):
    events: List[PredictionEvent] = Field(..., min_length=1, max_length=1000)


class BatchIngestResponse(BaseModel):
    batch_id: str
    accepted: int
    dispatch_mode: str
    timestamp: str


def _persist_batch_fallback(records: List[Dict[str, Any]], tenant_id: Optional[str]) -> None:
    """Background-thread fallback when Celery broker is unavailable."""
    token = current_tenant_id.set(tenant_id)
    try:
        for rec in records:
            save_reflection_to_db(rec)
    finally:
        current_tenant_id.reset(token)


def prepare_batch_records(
    events: List[PredictionEvent], tenant_id: Optional[str] = None
) -> List[Dict[str, Any]]:
    """Normalize events, assign UUIDv4 idempotency keys, and attach tenant scope."""
    now_iso = datetime.now(timezone.utc).isoformat()
    records: List[Dict[str, Any]] = []
    for event in events:
        records.append(
            {
                "event_id": event.event_id or f"evt_{uuid.uuid4().hex}",
                "tenant_id": tenant_id or "default",
                "model_id": event.model_id,
                "features": event.features,
                "prediction": event.prediction,
                "actual": event.actual,
                "latency_ms": event.latency_ms,
                "timestamp": event.timestamp or now_iso,
                "metadata": event.metadata,
            }
        )
    return records


@router.post(
    "/batch",
    response_model=BatchIngestResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def ingest_batch(
    payload: BatchIngestRequest,
    background_tasks: BackgroundTasks,
    auth: dict = Depends(verify_api_key_or_token),
) -> BatchIngestResponse:
    """
    Accept a batch of up to 1,000 schema-agnostic prediction events asynchronously.

    Returns 202 Accepted immediately while persistence runs in Celery (or a
    non-blocking background thread when Celery is offline).
    """
    batch_id = f"batch_{uuid.uuid4().hex[:12]}"
    tenant_id = current_tenant_id.get() or auth.get("tenant_id") or "default"
    records = prepare_batch_records(payload.events, tenant_id=tenant_id)

    dispatch_mode = "background_task"
    if not get_settings().is_testing:
        try:
            from app.cache import get_redis_client

            if get_redis_client() is not None:
                from app.worker import process_batch_reflections

                process_batch_reflections.apply_async(
                    args=[records], retry=False
                )
                dispatch_mode = "celery"
            else:
                background_tasks.add_task(_persist_batch_fallback, records, tenant_id)
        except Exception as exc:
            logger.warning(
                "Celery enqueue failed for %s (%s); falling back to BackgroundTasks.",
                batch_id,
                exc,
            )
            background_tasks.add_task(_persist_batch_fallback, records, tenant_id)
    else:
        background_tasks.add_task(_persist_batch_fallback, records, tenant_id)

    return BatchIngestResponse(
        batch_id=batch_id,
        accepted=len(records),
        dispatch_mode=dispatch_mode,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
