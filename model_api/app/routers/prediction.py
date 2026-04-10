"""
Prediction and feedback endpoints.
"""

import os
import time
import uuid
import logging
from datetime import datetime
from typing import Optional, List

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Request, Depends
from sklearn.metrics import accuracy_score
from slowapi import Limiter as SlowApiLimiter
from slowapi.util import get_remote_address

from app.config import (
    DATA_DIR, MODEL_VERSION, RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW,
    POSTGRES_AVAILABLE, PRED_LOG,
)
from app.database import get_db_connection, save_prediction_to_db, current_tenant_id
from app.cache import set_cached_prediction, get_cached_prediction
from app.exceptions import InvalidInputException
from app.schemas.prediction import PredictRequest, FeedbackRequest, PredictionResponse
from app.security import verify_api_key_or_token
from app.guardrails import guardrail_service, redact_pii
import app.config as cfg

limiter = SlowApiLimiter(key_func=get_remote_address)

REQUEST_COUNTER = Counter('model_requests_total', 'Total prediction requests', ['endpoint', 'status'])
REQUEST_LATENCY = Histogram('model_request_latency_seconds', 'Latency for prediction requests', ['endpoint'],
                            buckets=[0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0])
CLASS_COUNTER = Counter('model_prediction_class_count', 'Count of predictions per class', ['class'])
ACCURACY_GAUGE = Gauge('model_accuracy', 'Rolling model accuracy from feedback')
MISSING_RATIO = Gauge('model_missing_values_ratio', 'Share of missing values in recent inputs')
PRECISION_GAUGE = Gauge('model_precision', 'Model precision score')
RECALL_GAUGE = Gauge('model_recall', 'Model recall score')
F1_GAUGE = Gauge('model_f1_score', 'Model F1 score')
DATA_DRIFT_GAUGE = Gauge('drift_data_drift_score', 'Data drift score')
PREDICTION_DRIFT_GAUGE = Gauge('drift_prediction_drift_score', 'Prediction drift score')


# (Removed legacy _verify_api_key)


@router.post('/predict', response_model=PredictionResponse)
@limiter.limit(f"{RATE_LIMIT_REQUESTS}/{RATE_LIMIT_WINDOW}")
async def predict(
    request: Request,
    req: PredictRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    import app.config as cfg

    start_time = time.time()
    request_id = str(uuid.uuid4())

    try:
        REQUEST_COUNTER.labels(endpoint="predict", status="success").inc()

        payload = np.array([[
            req.sepal_length, req.sepal_width, req.petal_length, req.petal_width,
        ]])

        if np.isnan(payload).any() or np.isinf(payload).any():
            REQUEST_COUNTER.labels(endpoint="predict", status="validation_error").inc()
            raise InvalidInputException("Invalid input values: NaN or Inf detected")

        missing_ratio = float(np.isnan(payload).sum()) / payload.size
        MISSING_RATIO.set(missing_ratio)

        # --- ACTIVE GUARDRAILS ---
        features_dict = {
            'sepal_length': req.sepal_length,
            'sepal_width': req.sepal_width,
            'petal_length': req.petal_length,
            'petal_width': req.petal_width
        }
        
        guardrail_result = guardrail_service.validate_request(features_dict, data_type="tabular")
        
        if not guardrail_result.safe:
            logger.warning("guardrail_violation: id=%s violations=%s", request_id, guardrail_result.violations)
            if cfg.BLOCK_ON_GUARDRAIL:
                REQUEST_COUNTER.labels(endpoint="predict", status="guardrail_blocked").inc()
                raise HTTPException(
                    status_code=403, 
                    detail={
                        "error": "guardrail_violation",
                        "violations": guardrail_result.violations,
                        "message": "Request blocked by Active Monitoring Guardrails."
                    }
                )
        # -------------------------

        pred = int(cfg.model.predict(payload)[0])
        CLASS_COUNTER.labels(str(pred)).inc()

        pred_id = str(uuid.uuid4())
        ts = int(time.time())

        record = {
            'timestamp': ts, 'prediction_id': pred_id,
            'sepal_length': req.sepal_length, 'sepal_width': req.sepal_width,
            'petal_length': req.petal_length, 'petal_width': req.petal_width,
            'prediction': pred, 'actual': None,
        }

        # --- PII REDACTION ---
        record = redact_pii(record)
        # ---------------------

        db_saved = await save_prediction_to_db(record)
        if not db_saved:
            _append_prediction_log(record)

        response_data = {
            "prediction_id": pred_id, "prediction": pred,
            "request_id": request_id, "timestamp": datetime.now().isoformat(),
        }
        await set_cached_prediction(pred_id, response_data)

        process_time = (time.time() - start_time) * 1000
        REQUEST_LATENCY.labels(endpoint="predict").observe(process_time / 1000)

        logger.info("prediction_made: prediction_id=%s prediction=%s process_time_ms=%.2f",
                     pred_id, pred, process_time)

        return PredictionResponse(
            prediction_id=pred_id, prediction=pred,
            request_id=request_id, timestamp=datetime.now().isoformat(),
            processing_time_ms=round(process_time, 2),
        )

    except InvalidInputException:
        raise
    except HTTPException:
        raise
    except Exception as e:
        REQUEST_COUNTER.labels(endpoint="predict", status="error").inc()
        logger.error("prediction_failed: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail="Prediction failed. Check server logs for details.")

@router.post('/feedback')
async def submit_feedback(
    req: FeedbackRequest,
    api_key: bool = Depends(_verify_api_key),
):
    cached = await get_cached_prediction(req.prediction_id)
    if cached:
        logger.info("feedback_for_cached_prediction: %s", req.prediction_id)

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    UPDATE predictions SET actual_class = %s
                    WHERE prediction_uuid = %s AND actual_class IS NULL
                """, (req.actual, req.prediction_id))
                conn.commit()

                cursor.execute("""
                    SELECT accuracy_score(actual_class::int, prediction::int) as acc
                    FROM predictions WHERE actual_class IS NOT NULL
                """)
                result = cursor.fetchone()
                if result and result[0]:
                    ACCURACY_GAUGE.set(result[0])

                cursor.close()
                conn.close()

                return {"status": "updated", "prediction_id": req.prediction_id,
                        "actual": req.actual, "source": "database"}
            except Exception as e:
                logger.warning("database_feedback_failed: %s", e)
                if conn:
                    conn.close()

    if not os.path.exists(PRED_LOG):
        return {"status": "no_log"}

    try:
        df = pd.read_csv(PRED_LOG)
    except Exception as e:
        return {"status": "error", "message": str(e)}

    if 'prediction_id' not in df.columns:
        return {"status": "invalid_log"}

    mask = df['prediction_id'] == req.prediction_id
    if mask.any():
        df.loc[mask, 'actual'] = req.actual
        df.to_csv(PRED_LOG, index=False)

        valid = df.dropna(subset=['actual'])
        if not valid.empty:
            acc = accuracy_score(valid['actual'].astype(int), valid['prediction'].astype(int))
            ACCURACY_GAUGE.set(acc)

        return {"status": "updated", "prediction_id": req.prediction_id,
                "actual": req.actual, "source": "csv"}
    else:
        return {"status": "not_found", "prediction_id": req.prediction_id}


@router.get('/predictions/unlabeled')
async def get_unlabeled_predictions(limit: int = 100):
    """Get predictions that are missing actual labels (ground truth)"""
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT prediction_uuid, created_at, sepal_length, sepal_width, petal_length, petal_width, prediction 
                    FROM predictions WHERE actual_class IS NULL 
                    ORDER BY created_at DESC LIMIT %s
                """, (limit,))
                results = cursor.fetchall()
                cursor.close()
                conn.close()
                return results
            except Exception as e:
                logger.warning(f"Failed to fetch unlabeled from DB: {e}")
                if conn: conn.close()
    
    # Fallback to CSV
    if os.path.exists(PRED_LOG):
        try:
            df = pd.read_csv(PRED_LOG)
            unlabeled = df[df['actual'].isna()].sort_values('timestamp', ascending=False).head(limit)
            return unlabeled.to_dict('records')
        except Exception as e:
            return {"error": str(e)}
            
    return []


@router.post('/feedback/bulk')
async def submit_bulk_feedback(feedback_list: List[FeedbackRequest]):
    """Submit multiple feedback labels at once"""
    results = []
    for feedback in feedback_list:
        res = await submit_feedback(feedback)
        results.append(res)
    return {"processed": len(results), "results": results}


def _append_prediction_log(record: dict):
    """Append prediction to CSV log"""
    try:
        header_needed = not os.path.exists(PRED_LOG)
        df = pd.DataFrame([record])
        df.to_csv(PRED_LOG, mode='a', index=False, header=header_needed)
    except Exception as e:
        logger.error("csv_log_failed: %s", e)
