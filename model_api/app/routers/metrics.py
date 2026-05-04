"""
Darpan Mirror Metrics: slices, Prometheus, custom metrics, and evaluation.
"""

import re
import logging
from datetime import datetime
from typing import Optional, List, Dict, Any

# (import consolidated) 
from app.security_rbac import require_roles
from app.audit import log_action
from fastapi.responses import Response
from pydantic import BaseModel, Field
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST

from app.config import POSTGRES_AVAILABLE, _custom_metrics_store, metrics_history
from app.database import get_db_connection
from app.security import verify_api_key_or_token
from fastapi import APIRouter, HTTPException, Depends

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Monitoring"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


# ---------- Schemas ----------

class SliceMetricResponse(BaseModel):
    slice_name: str
    slice_value: str
    model_version: str
    sample_size: int
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1: Optional[float] = None
    tpr: Optional[float] = None
    fpr: Optional[float] = None
    drift_score: Optional[float] = None
    calculated_at: Optional[str] = None


class CustomMetricCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    query: str = Field(..., min_length=1)
    threshold: float
    direction: str = Field(default="above", pattern="^(above|below)$")
    description: Optional[str] = None


class CustomMetricResponse(BaseModel):
    name: str
    query: str
    threshold: float
    direction: str
    description: Optional[str] = None
    value: Optional[float] = None
    triggered: Optional[bool] = None


class CustomMetricEvaluationResponse(BaseModel):
    name: str
    value: float
    threshold: float
    direction: str
    triggered: bool
    query: str
    description: str


# ---------- Sample data ----------

_SAMPLE_SLICE_METRICS = [
    SliceMetricResponse(slice_name="region", slice_value="US", model_version="1.0.0",
                        sample_size=1250, accuracy=0.92, precision=0.90, recall=0.91, f1=0.905,
                        tpr=0.91, fpr=0.05, drift_score=0.08, calculated_at=datetime.utcnow().isoformat()),
    SliceMetricResponse(slice_name="region", slice_value="EU", model_version="1.0.0",
                        sample_size=980, accuracy=0.89, precision=0.87, recall=0.88, f1=0.875,
                        tpr=0.88, fpr=0.07, drift_score=0.12, calculated_at=datetime.utcnow().isoformat()),
    SliceMetricResponse(slice_name="region", slice_value="APAC", model_version="1.0.0",
                        sample_size=720, accuracy=0.85, precision=0.82, recall=0.84, f1=0.83,
                        tpr=0.84, fpr=0.10, drift_score=0.18, calculated_at=datetime.utcnow().isoformat()),
    SliceMetricResponse(slice_name="user_type", slice_value="premium", model_version="1.0.0",
                        sample_size=1500, accuracy=0.94, precision=0.93, recall=0.92, f1=0.925,
                        tpr=0.92, fpr=0.03, drift_score=0.05, calculated_at=datetime.utcnow().isoformat()),
    SliceMetricResponse(slice_name="user_type", slice_value="standard", model_version="1.0.0",
                        sample_size=2100, accuracy=0.88, precision=0.86, recall=0.87, f1=0.865,
                        tpr=0.87, fpr=0.08, drift_score=0.15, calculated_at=datetime.utcnow().isoformat()),
    SliceMetricResponse(slice_name="user_type", slice_value="trial", model_version="1.0.0",
                        sample_size=450, accuracy=0.82, precision=0.79, recall=0.81, f1=0.80,
                        tpr=0.81, fpr=0.12, drift_score=0.25, calculated_at=datetime.utcnow().isoformat()),
]


# ---------- Endpoints ----------

@router.get('/metrics/slices', response_model=List[SliceMetricResponse])
async def get_slice_metrics(
    model_version: Optional[str] = None,
    slice_name: Optional[str] = None,
    role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist'])),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(action="fetch_slice_metrics", user=None, user_role=role, details={"model_version": model_version, "slice_name": slice_name})
    if not POSTGRES_AVAILABLE:
        return _SAMPLE_SLICE_METRICS

    conn = get_db_connection()
    if not conn:
        return _SAMPLE_SLICE_METRICS

    try:
        cursor = conn.cursor()
        query = """
            SELECT slice_name, slice_value, model_version, sample_size,
                   accuracy, precision, recall, f1,
                   true_positives, false_positives, true_negatives, false_negatives,
                   created_at
            FROM slice_metrics WHERE 1=1
        """
        params = []
        if model_version:
            query += " AND model_version = %s"
            params.append(model_version)
        if slice_name:
            query += " AND slice_name = %s"
            params.append(slice_name)
        query += " ORDER BY slice_name, sample_size DESC"

        cursor.execute(query, params)
        rows = cursor.fetchall()

        results = []
        for row in rows:
            tp, fp, tn, fn_val = row[8], row[9], row[10], row[11]
            tpr = tp / (tp + fn_val) if (tp + fn_val) > 0 else None
            fpr = fp / (fp + tn) if (fp + tn) > 0 else None
            results.append(SliceMetricResponse(
                slice_name=row[0], slice_value=row[1], model_version=row[2],
                sample_size=row[3], accuracy=row[4], precision=row[5],
                recall=row[6], f1=row[7], tpr=tpr, fpr=fpr,
                calculated_at=row[12].isoformat() if row[12] else None,
            ))

        cursor.close()
        conn.close()
        return results
    except Exception as e:
        logger.error("slice_metrics_error: %s", e)
        raise HTTPException(status_code=500, detail=f"Failed to fetch slice metrics: {e}")


@router.get('/metrics')
async def metrics(role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist']))) -> Response:
    log_action(action="fetch_metrics", user=None, user_role=role, details={})
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


@router.get('/metrics/custom', response_model=List[CustomMetricResponse])
async def list_custom_metrics(
    role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist'])),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(action="list_custom_metrics", user=None, user_role=role, details={})
    try:
        latest_metrics = _get_latest_metrics_for_evaluation()
        results = []
        for name, config in _custom_metrics_store.items():
            value = _evaluate_custom_query(config.get("query", ""), latest_metrics)
            triggered = (value > config["threshold"]) if config["direction"] == "above" else (value < config["threshold"])
            results.append(CustomMetricResponse(
                name=name, query=config["query"], threshold=config["threshold"],
                direction=config["direction"], description=config.get("description"),
                value=round(value, 4), triggered=triggered,
            ))
        return results
    except Exception as e:
        logger.error("custom_metrics_list_failed: %s", e)
        return [
            CustomMetricResponse(name=n, query=c["query"], threshold=c["threshold"],
                                 direction=c["direction"], description=c.get("description"))
            for n, c in _custom_metrics_store.items()
        ]


@router.post('/metrics/custom', response_model=CustomMetricResponse)
async def create_custom_metric(
    req: CustomMetricCreateRequest,
    role: str = Depends(require_roles(['admin','ops','ml_engineer'])),
    auth: dict = Depends(verify_api_key_or_token),
):
    if req.name in _custom_metrics_store:
        raise HTTPException(status_code=409, detail=f"Custom metric '{req.name}' already exists")

    _custom_metrics_store[req.name] = {
        "query": req.query, "threshold": req.threshold,
        "direction": req.direction, "description": req.description or "",
    }
    return CustomMetricResponse(
        name=req.name, query=req.query, threshold=req.threshold,
        direction=req.direction, description=req.description,
    )


@router.delete('/metrics/custom/{name}')
async def delete_custom_metric(
    name: str,
    role: str = Depends(require_roles(['admin','ops','ml_engineer'])),
    auth: dict = Depends(verify_api_key_or_token),
):
    if name not in _custom_metrics_store:
        raise HTTPException(status_code=404, detail=f"Custom metric '{name}' not found")
    del _custom_metrics_store[name]
    return {"status": "deleted", "name": name}


@router.get('/metrics/custom/evaluate', response_model=List[CustomMetricEvaluationResponse])
async def evaluate_custom_metrics(
    role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist'] each=True)),
    auth: dict = Depends(verify_api_key_or_token),
):
    latest_metrics = _get_latest_metrics_for_evaluation()
    results = []
    for name, config in _custom_metrics_store.items():
        value = _evaluate_custom_query(config.get("query", ""), latest_metrics)
        triggered = (value > config["threshold"]) if config["direction"] == "above" else (value < config["threshold"])
        results.append(CustomMetricEvaluationResponse(
            name=name, value=round(value, 4), threshold=config["threshold"],
            direction=config["direction"], triggered=triggered,
            query=config.get("query", ""), description=config.get("description", ""),
        ))
    return results


# ---------- Helpers ----------

def _get_latest_metrics_for_evaluation() -> dict:
    try:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute("""
                SELECT metric_name, value FROM monitoring_metrics
                WHERE timestamp > NOW() - INTERVAL '1 hour'
                ORDER BY timestamp DESC LIMIT 50
            """)
            rows = cursor.fetchall()
            cursor.close()
            conn.close()
            result = {row["metric_name"]: row["value"] for row in rows}
            if result:
                return result
    except Exception as e:
        logger.error(f"Failed to fetch latest metrics from DB: {e}")

    if metrics_history:
        return metrics_history[-1]
    return {
        "darpan_data_drift": 0.12, "darpan_prediction_reflection": 0.08,
        "darpan_missing_ratio": 0.02, "darpan_accuracy": 0.95,
        "darpan_precision": 0.93, "darpan_recall": 0.94, "darpan_f1_score": 0.935,
        "feature_reflection": {"sepal_length": 0.1, "sepal_width": 0.08, "petal_length": 0.15, "petal_width": 0.12},
    }


def _evaluate_custom_query(query: str, metrics: dict) -> float:
    query = query.strip()

    agg_match = re.match(r'^(avg|mean|max|min|sum|count)\((.+)\)$', query, re.IGNORECASE)
    if agg_match:
        func_name = agg_match.group(1).lower()
        metric_key = agg_match.group(2).strip()
        metric_value = metrics.get(metric_key, {})
        if isinstance(metric_value, dict):
            values = [v for v in metric_value.values() if isinstance(v, (int, float))]
            if not values:
                return 0.0
            if func_name in ('avg', 'mean'):
                return sum(values) / len(values)
            elif func_name == 'max':
                return max(values)
            elif func_name == 'min':
                return min(values)
            elif func_name == 'sum':
                return sum(values)
            elif func_name == 'count':
                return float(len(values))
        elif isinstance(metric_value, (int, float)):
            return float(metric_value)
        return 0.0

    expr = query
    for key, value in sorted(metrics.items(), key=lambda x: -len(str(x[0]))):
        if isinstance(value, dict):
            vals = [v for v in value.values() if isinstance(v, (int, float))]
            numeric_value = sum(vals) / len(vals) if vals else 0.0
        elif isinstance(value, (int, float)):
            numeric_value = float(value)
        else:
            numeric_value = 0.0
        expr = expr.replace(key, str(numeric_value))

    try:
        if re.match(r'^[\d\s\+\-\*\/\.\(\)]+$', expr):
            # Use restricted eval — only math operators, no builtins
            result = eval(expr, {"__builtins__": {}}, {})  # noqa: S307
            return float(result) if result is not None else 0.0
    except Exception as e:
        logger.warning(f"Safe eval failed for expr '{expr}': {e}")

    if query in metrics and isinstance(metrics[query], (int, float)):
        return float(metrics[query])
    return 0.0
