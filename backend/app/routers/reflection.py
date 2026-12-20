"""
Darpan Reflection and Mirror Refinement (Feedback) endpoints.
"""

import os
import time
import uuid
import logging
from datetime import datetime
from typing import List

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Request, Depends
from sklearn.metrics import accuracy_score
from slowapi import Limiter as SlowApiLimiter
from slowapi.util import get_remote_address
from prometheus_client import Counter, Histogram, Gauge

from app.config import (
    RATE_LIMIT_REQUESTS,
    RATE_LIMIT_WINDOW,
    POSTGRES_AVAILABLE,
    PRED_LOG,
)
from app.database import get_db_connection, save_reflection_to_db
from app.cache import set_cached_prediction, get_cached_prediction
from app.exceptions import InvalidInputException
from app.schemas.reflection import ReflectRequest, FeedbackRequest, ReflectionResponse
from app.security import verify_api_key_or_token
from app.guardrails import guardrail_service, redact_pii
import app.config as cfg

router = APIRouter()
logger = logging.getLogger(__name__)
limiter = SlowApiLimiter(key_func=get_remote_address)

# Darpan Mirror Metrics
REFLECT_COUNTER = Counter(
    "darpan_reflect_total", "Total reflection requests", ["endpoint", "status"]
)
REFLECT_LATENCY = Histogram(
    "darpan_reflect_latency_seconds",
    "Latency for mirror reflections",
    ["endpoint"],
    buckets=[0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0],
)
CLASS_COUNTER = Counter(
    "darpan_reflect_class_count", "Count of reflections per class", ["class"]
)
ACCURACY_GAUGE = Gauge("darpan_accuracy", "Rolling mirror accuracy from feedback")
MISSING_RATIO = Gauge(
    "darpan_missing_ratio", "Share of missing values in recent reflections"
)
PRECISION_GAUGE = Gauge("darpan_precision", "Mirror precision score")
RECALL_GAUGE = Gauge("darpan_recall", "Mirror recall score")
F1_GAUGE = Gauge("darpan_f1_score", "Mirror F1 score")
MIRROR_DIFFERENTIAL_GAUGE = Gauge(
    "darpan_mirror_differential", "Mirror differential (reflection) score"
)
REFLECTION_SHIFT_GAUGE = Gauge("darpan_prediction_reflection", "Reflection shift score")


@router.post("/reflect", response_model=ReflectionResponse)
@limiter.limit(f"{RATE_LIMIT_REQUESTS}/{RATE_LIMIT_WINDOW}")
async def reflect(
    request: Request,
    req: ReflectRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    start_time = time.time()
    request_id = str(uuid.uuid4())

    try:
        REFLECT_COUNTER.labels(endpoint="reflect", status="success").inc()

        payload = np.array(
            [
                [
                    req.sepal_length,
                    req.sepal_width,
                    req.petal_length,
                    req.petal_width,
                ]
            ]
        )

        if np.isnan(payload).any() or np.isinf(payload).any():
            REFLECT_COUNTER.labels(endpoint="reflect", status="validation_error").inc()
            raise InvalidInputException("Invalid reflection input: NaN or Inf detected")

        missing_ratio = float(np.isnan(payload).sum()) / payload.size
        MISSING_RATIO.set(missing_ratio)

        # --- ACTIVE GUARDRAILS ---
        features_dict = {
            "sepal_length": req.sepal_length,
            "sepal_width": req.sepal_width,
            "petal_length": req.petal_length,
            "petal_width": req.petal_width,
        }

        guardrail_result = guardrail_service.validate_request(
            features_dict, data_type="tabular"
        )

        if not guardrail_result.safe:
            logger.warning(
                "mirror_guardrail_violation: id=%s violations=%s",
                request_id,
                guardrail_result.violations,
            )
            if cfg.BLOCK_ON_GUARDRAIL:
                REFLECT_COUNTER.labels(
                    endpoint="reflect", status="guardrail_blocked"
                ).inc()
                raise HTTPException(
                    status_code=403,
                    detail={
                        "error": "mirror_guardrail_violation",
                        "violations": guardrail_result.violations,
                        "message": "Reflection blocked by Darpan Active Guardrails.",
                    },
                )
        # -------------------------

        # Perform reflection (prediction)
        # We need probabilities for confidence calculation
        try:
            proba = cfg.model.predict_proba(payload)[0].tolist()
        except Exception:
            proba = None

        prediction = int(cfg.model.predict(payload)[0])
        CLASS_COUNTER.labels(str(prediction)).inc()

        # --- CORE DEEP LOGIC: XAI & CONFIDENCE ---
        from app.xai import xai_engine

        confidence = guardrail_service.compute_confidence_score(features_dict, proba)
        explainability = xai_engine.explain_prediction(cfg.model, payload, prediction)
        # -----------------------------------------

        reflection_id = str(uuid.uuid4())
        ts = int(time.time())

        workspace_id = getattr(request.state, "workspace_id", None)
        record = {
            "timestamp": ts,
            "prediction_id": reflection_id,
            "sepal_length": req.sepal_length,
            "sepal_width": req.sepal_width,
            "petal_length": req.petal_length,
            "petal_width": req.petal_width,
            "prediction": prediction,
            "actual": None,
            "confidence": confidence,
            "workspace_id": workspace_id,
        }

        # --- PII REDACTION ---
        record = redact_pii(record)
        # ---------------------

        # Persistent Observe
        db_saved = await save_reflection_to_db(record)
        if not db_saved:
            _append_reflection_log(record)

        process_time = (time.time() - start_time) * 1000

        response_data = {
            "reflection_id": reflection_id,
            "reflection": prediction,
            "confidence": round(confidence, 4),
            "explainability": explainability,
            "request_id": request_id,
            "timestamp": datetime.now().isoformat(),
            "processing_time_ms": round(process_time, 2),
        }

        # Standardize cache key
        await set_cached_prediction(reflection_id, response_data)

        REFLECT_LATENCY.labels(endpoint="reflect").observe(process_time / 1000)

        logger.info(
            "reflection_captured: reflection_id=%s reflection=%s confidence=%.4f process_time_ms=%.2f",
            reflection_id,
            prediction,
            confidence,
            process_time,
        )

        return ReflectionResponse(**response_data)

    except InvalidInputException:
        raise
    except HTTPException:
        raise
    except Exception as e:
        REFLECT_COUNTER.labels(endpoint="reflect", status="error").inc()
        logger.error("reflection_failed: %s", e, exc_info=True)
        raise HTTPException(
            status_code=500, detail="Darpan Reflection failed. Check Mirror logs."
        )


@router.post("/feedback")
async def submit_feedback(
    req: FeedbackRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    """Refine Mirror Reflections with ground truth"""
    cached = await get_cached_prediction(req.reflection_id)
    if cached:
        logger.info("refining_cached_reflection: %s", req.reflection_id)

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                # Update reflections table
                cursor.execute(
                    """
                    UPDATE reflections SET actual_class = %s
                    WHERE reflection_uuid = %s AND actual_class IS NULL
                """,
                    (req.actual, req.reflection_id),
                )
                conn.commit()

                cursor.execute("""
                    SELECT accuracy_score(actual_class::int, prediction::int) as acc
                    FROM reflections WHERE actual_class IS NOT NULL
                """)
                result = cursor.fetchone()
                if result and result[0]:
                    ACCURACY_GAUGE.set(result[0])

                cursor.close()
                conn.close()

                return {
                    "status": "refined",
                    "reflection_id": req.reflection_id,
                    "actual": req.actual,
                    "source": "darpan_mirror_db",
                }
            except Exception as e:
                logger.warning("mirror_refinement_failed: %s", e)
                if conn:
                    conn.close()

    # Fallback to local logs
    if not os.path.exists(PRED_LOG):
        return {"status": "no_shadow_mirror_log"}

    try:
        df = pd.read_csv(PRED_LOG)
    except Exception as e:
        return {"status": "error", "message": f"Shadow Mirror access failed: {e}"}

    if "prediction_id" not in df.columns:
        return {"status": "invalid_shadow_mirror_log"}

    mask = df["prediction_id"] == req.reflection_id
    if mask.any():
        df.loc[mask, "actual"] = req.actual
        df.to_csv(PRED_LOG, index=False)

        valid = df.dropna(subset=["actual"])
        if not valid.empty:
            acc = accuracy_score(
                valid["actual"].astype(int), valid["prediction"].astype(int)
            )
            ACCURACY_GAUGE.set(acc)

        return {
            "status": "refined",
            "reflection_id": req.reflection_id,
            "actual": req.actual,
            "source": "shadow_mirror_csv",
        }
    else:
        return {"status": "reflection_not_found", "reflection_id": req.reflection_id}


@router.get("/reflections/unlabeled")
async def get_unlabeled_reflections(limit: int = 100, request: Request = None):
    """Get reflections that are missing actual labels (ground truth)"""
    workspace_id = None
    if request is not None:
        workspace_id = (
            getattr(request.state, "workspace_id", None)
            or request.headers.get("X-Workspace-Id")
            or request.headers.get("X_WORKSPACE_ID")
        )
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                if workspace_id:
                    cursor.execute(
                        """
                        SELECT reflection_uuid, created_at, sepal_length, sepal_width, petal_length, petal_width, prediction 
                        FROM reflections WHERE actual_class IS NULL AND workspace_id = %s
                        ORDER BY created_at DESC LIMIT %s
                    """,
                        (workspace_id, limit),
                    )
                else:
                    cursor.execute(
                        """
                        SELECT reflection_uuid, created_at, sepal_length, sepal_width, petal_length, petal_width, prediction 
                        FROM reflections WHERE actual_class IS NULL 
                        ORDER BY created_at DESC LIMIT %s
                    """,
                        (limit,),
                    )
                results = cursor.fetchall()
                cursor.close()
                conn.close()
                return results
            except Exception as e:
                logger.warning(f"Failed to fetch unlabeled reflections from DB: {e}")
                if conn:
                    conn.close()

    # Fallback to CSV
    if os.path.exists(PRED_LOG):
        try:
            df = pd.read_csv(PRED_LOG)
            unlabeled = (
                df[df["actual"].isna()]
                .sort_values("timestamp", ascending=False)
                .head(limit)
            )
            return unlabeled.to_dict("records")
        except Exception as e:
            return {"error": str(e)}

    return []


@router.post("/feedback/bulk")
async def submit_bulk_feedback(feedback_list: List[FeedbackRequest]):
    """Submit multiple refinement points at once"""
    results = []
    for feedback in feedback_list:
        res = await submit_feedback(feedback)
        results.append(res)
    return {"processed": len(results), "results": results}


def _append_reflection_log(record: dict):
    """Append reflection to Shadow Mirror CSV log"""
    try:
        header_needed = not os.path.exists(PRED_LOG)
        df = pd.DataFrame([record])
        df.to_csv(PRED_LOG, mode="a", index=False, header=header_needed)
    except Exception as e:
        logger.error("shadow_mirror_log_failed: %s", e)
