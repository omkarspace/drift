"""
A/B testing endpoints.
"""

import logging
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from app.config import POSTGRES_AVAILABLE, _ab_experiments
from app.database import get_db_connection
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(tags=["A/B Testing"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


# ---------- Schemas ----------


class ABExperimentCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    model_a: str = Field(..., min_length=1, max_length=100)
    model_b: str = Field(..., min_length=1, max_length=100)
    traffic_split: float = Field(default=0.5, ge=0.0, le=1.0)


class ABExperimentResponse(BaseModel):
    id: int
    name: str
    model_a: str
    model_b: str
    traffic_split: float
    status: str
    created_at: str
    total_predictions_a: int = 0
    total_predictions_b: int = 0
    accuracy_a: Optional[float] = None
    accuracy_b: Optional[float] = None
    p_value: Optional[float] = None
    winner: Optional[str] = None
    confidence: Optional[float] = None


class ABRecordRequest(BaseModel):
    model_version: str = Field(..., min_length=1)
    prediction: int
    actual: Optional[int] = None


# ---------- Endpoints ----------


@router.get("/ab/experiments", response_model=List[ABExperimentResponse])
async def list_ab_experiments(
    auth: dict = Depends(verify_api_key_or_token),
):
    results = []

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute("SELECT * FROM ab_experiments ORDER BY created_at DESC")
                rows = cursor.fetchall()
                for row in rows:
                    exp_id = row["id"]
                    cursor.execute(
                        "SELECT model_version, COUNT(*) as cnt FROM ab_predictions WHERE experiment_id = %s GROUP BY model_version",
                        (exp_id,),
                    )
                    counts = {r["model_version"]: r["cnt"] for r in cursor.fetchall()}

                    acc_a, acc_b = _calculate_ab_accuracy(
                        cursor, exp_id, row["model_a"], row["model_b"]
                    )
                    p_value, winner, confidence = _calculate_ab_significance(
                        cursor, exp_id, row["model_a"], row["model_b"]
                    )

                    results.append(
                        ABExperimentResponse(
                            id=exp_id,
                            name=row["name"],
                            model_a=row["model_a"],
                            model_b=row["model_b"],
                            traffic_split=row["traffic_split"],
                            status=row["status"],
                            created_at=(
                                row["created_at"].isoformat()
                                if row["created_at"]
                                else ""
                            ),
                            total_predictions_a=counts.get(row["model_a"], 0),
                            total_predictions_b=counts.get(row["model_b"], 0),
                            accuracy_a=acc_a,
                            accuracy_b=acc_b,
                            p_value=p_value,
                            winner=winner,
                            confidence=confidence,
                        )
                    )
                cursor.close()
                conn.close()
                return results
            except Exception as e:
                logger.error("ab_experiments_query_failed: %s", e)
                if conn:
                    conn.close()

    # In-memory fallback
    for exp_id, exp in _ab_experiments.items():
        preds_a = [
            p
            for p in exp.get("predictions", [])
            if p["model_version"] == exp["model_a"]
        ]
        preds_b = [
            p
            for p in exp.get("predictions", [])
            if p["model_version"] == exp["model_b"]
        ]
        acc_a = _calc_accuracy(preds_a)
        acc_b = _calc_accuracy(preds_b)

        results.append(
            ABExperimentResponse(
                id=exp_id,
                name=exp["name"],
                model_a=exp["model_a"],
                model_b=exp["model_b"],
                traffic_split=exp["traffic_split"],
                status=exp["status"],
                created_at=exp.get("created_at", ""),
                total_predictions_a=len(preds_a),
                total_predictions_b=len(preds_b),
                accuracy_a=acc_a,
                accuracy_b=acc_b,
            )
        )
    return results


@router.post("/ab/experiments", response_model=ABExperimentResponse)
async def create_ab_experiment(
    req: ABExperimentCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    import app.config as cfg

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute(
                    """
                    INSERT INTO ab_experiments (name, model_a, model_b, traffic_split, status)
                    VALUES (%s, %s, %s, %s, 'active') RETURNING *
                """,
                    (req.name, req.model_a, req.model_b, req.traffic_split),
                )
                row = cursor.fetchone()
                conn.commit()
                cursor.close()
                conn.close()
                return ABExperimentResponse(
                    id=row["id"],
                    name=row["name"],
                    model_a=row["model_a"],
                    model_b=row["model_b"],
                    traffic_split=row["traffic_split"],
                    status=row["status"],
                    created_at=(
                        row["created_at"].isoformat() if row["created_at"] else ""
                    ),
                )
            except Exception as e:
                logger.error("ab_experiment_create_failed: %s", e)
                if conn:
                    conn.close()

    exp_id = cfg._ab_next_id
    cfg._ab_next_id += 1
    cfg._ab_experiments[exp_id] = {
        "name": req.name,
        "model_a": req.model_a,
        "model_b": req.model_b,
        "traffic_split": req.traffic_split,
        "status": "active",
        "created_at": datetime.now().isoformat(),
        "predictions": [],
    }
    return ABExperimentResponse(
        id=exp_id,
        name=req.name,
        model_a=req.model_a,
        model_b=req.model_b,
        traffic_split=req.traffic_split,
        status="active",
        created_at=datetime.now().isoformat(),
    )


@router.post("/ab/experiments/{exp_id}/record")
async def record_ab_prediction(
    exp_id: int,
    req: ABRecordRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO ab_predictions (experiment_id, model_version, prediction, actual)
                    VALUES (%s, %s, %s, %s)
                """,
                    (exp_id, req.model_version, req.prediction, req.actual),
                )
                conn.commit()
                cursor.close()
                conn.close()
                return {"status": "recorded", "experiment_id": exp_id}
            except Exception as e:
                logger.error("ab_record_failed: %s", e)
                if conn:
                    conn.close()

    if exp_id in _ab_experiments:
        _ab_experiments[exp_id]["predictions"].append(
            {
                "model_version": req.model_version,
                "prediction": req.prediction,
                "actual": req.actual,
                "timestamp": datetime.now().isoformat(),
            }
        )
    return {"status": "recorded", "experiment_id": exp_id}


@router.get("/ab/experiments/{exp_id}/results")
async def get_ab_results(
    exp_id: int,
    auth: dict = Depends(verify_api_key_or_token),
):
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute("SELECT * FROM ab_experiments WHERE id = %s", (exp_id,))
                exp = cursor.fetchone()
                if not exp:
                    raise HTTPException(status_code=404, detail="Experiment not found")

                cursor.execute(
                    "SELECT * FROM ab_predictions WHERE experiment_id = %s ORDER BY created_at",
                    (exp_id,),
                )
                predictions = cursor.fetchall()
                cursor.close()
                conn.close()

                preds_a = [
                    p for p in predictions if p["model_version"] == exp["model_a"]
                ]
                preds_b = [
                    p for p in predictions if p["model_version"] == exp["model_b"]
                ]
                return _build_ab_results(exp, preds_a, preds_b)
            except HTTPException:
                raise
            except Exception as e:
                logger.error("ab_results_failed: %s", e)
                if conn:
                    conn.close()

    if exp_id not in _ab_experiments:
        raise HTTPException(status_code=404, detail="Experiment not found")

    exp = _ab_experiments[exp_id]
    preds = exp.get("predictions", [])
    preds_a = [p for p in preds if p["model_version"] == exp["model_a"]]
    preds_b = [p for p in preds if p["model_version"] == exp["model_b"]]
    return _build_ab_results(exp, preds_a, preds_b)


@router.put("/ab/experiments/{exp_id}/status")
async def update_ab_status(
    exp_id: int,
    status: str = "completed",
    auth: dict = Depends(verify_api_key_or_token),
):
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute(
                    "UPDATE ab_experiments SET status = %s WHERE id = %s RETURNING *",
                    (status, exp_id),
                )
                row = cursor.fetchone()
                if not row:
                    raise HTTPException(status_code=404, detail="Experiment not found")
                conn.commit()
                cursor.close()
                conn.close()
                return {"status": status, "experiment_id": exp_id}
            except HTTPException:
                raise
            except Exception as e:
                logger.error("ab_status_update_failed: %s", e)
                if conn:
                    conn.close()

    if exp_id not in _ab_experiments:
        raise HTTPException(status_code=404, detail="Experiment not found")
    _ab_experiments[exp_id]["status"] = status
    return {"status": status, "experiment_id": exp_id}


# ---------- Helpers ----------


def _calc_accuracy(predictions: list) -> Optional[float]:
    with_actual = [p for p in predictions if p.get("actual") is not None]
    if len(with_actual) < 5:
        return None
    correct = sum(1 for p in with_actual if p["prediction"] == p["actual"])
    return round(correct / len(with_actual), 4)


def _calculate_ab_accuracy(cursor, exp_id: int, model_a: str, model_b: str):
    acc = {}
    for model in [model_a, model_b]:
        cursor.execute(
            """
            SELECT prediction, actual FROM ab_predictions
            WHERE experiment_id = %s AND model_version = %s AND actual IS NOT NULL
        """,
            (exp_id, model),
        )
        rows = cursor.fetchall()
        if len(rows) >= 5:
            correct = sum(1 for r in rows if r["prediction"] == r["actual"])
            acc[model] = round(correct / len(rows), 4)
        else:
            acc[model] = None
    return acc.get(model_a), acc.get(model_b)


def _calculate_ab_significance(cursor, exp_id: int, model_a: str, model_b: str):
    try:
        from scipy import stats as scipy_stats

        data = {}
        for model in [model_a, model_b]:
            cursor.execute(
                """
                SELECT prediction, actual FROM ab_predictions
                WHERE experiment_id = %s AND model_version = %s AND actual IS NOT NULL
            """,
                (exp_id, model),
            )
            rows = cursor.fetchall()
            if len(rows) >= 10:
                correct = sum(1 for r in rows if r["prediction"] == r["actual"])
                incorrect = len(rows) - correct
                data[model] = {
                    "correct": correct,
                    "incorrect": incorrect,
                    "total": len(rows),
                }

        if model_a in data and model_b in data:
            contingency = [
                [data[model_a]["correct"], data[model_a]["incorrect"]],
                [data[model_b]["correct"], data[model_b]["incorrect"]],
            ]
            chi2, p_value, _, _ = scipy_stats.chi2_contingency(contingency)

            acc_a = data[model_a]["correct"] / data[model_a]["total"]
            acc_b = data[model_b]["correct"] / data[model_b]["total"]
            winner = model_a if acc_a > acc_b else model_b if acc_b > acc_a else None
            confidence = round(1 - p_value, 4) if p_value is not None else None

            return (
                round(p_value, 4) if p_value is not None else None,
                winner,
                confidence,
            )
    except Exception as e:
        logger.error(f"A/B significance calculation failed: {e}", exc_info=True)

    return None, None, None


def _build_ab_results(exp, preds_a, preds_b):
    acc_a = _calc_accuracy(preds_a)
    acc_b = _calc_accuracy(preds_b)

    winner = None
    if acc_a is not None and acc_b is not None:
        if acc_a > acc_b:
            winner = (
                exp.get("model_a", "model_a")
                if isinstance(exp, dict)
                else exp["model_a"]
            )
        elif acc_b > acc_a:
            winner = (
                exp.get("model_b", "model_b")
                if isinstance(exp, dict)
                else exp["model_b"]
            )

    model_a = exp.get("model_a", "") if isinstance(exp, dict) else exp["model_a"]
    model_b = exp.get("model_b", "") if isinstance(exp, dict) else exp["model_b"]

    return {
        "experiment": {
            "name": exp.get("name", "") if isinstance(exp, dict) else exp["name"],
            "model_a": model_a,
            "model_b": model_b,
            "status": (
                exp.get("status", "active") if isinstance(exp, dict) else exp["status"]
            ),
        },
        "model_a": {
            "total_predictions": len(preds_a),
            "with_feedback": sum(
                1
                for p in preds_a
                if (p.get("actual") if isinstance(p, dict) else p["actual"]) is not None
            ),
            "accuracy": acc_a,
        },
        "model_b": {
            "total_predictions": len(preds_b),
            "with_feedback": sum(
                1
                for p in preds_b
                if (p.get("actual") if isinstance(p, dict) else p["actual"]) is not None
            ),
            "accuracy": acc_b,
        },
        "winner": winner,
        "significance": None,
    }
