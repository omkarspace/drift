"""
LLM Monitoring endpoints.
"""

import logging
import hashlib
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(tags=["LLM Monitoring"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None

from app.config import POSTGRES_AVAILABLE
from app.database import get_db_connection
from app.guardrails import redact_pii, guardrail_service
from app.security import verify_api_key_or_token
from app.main import limiter


class LLMLogRequest(BaseModel):
    model_id: str = Field(..., description="LLM model identifier")
    provider: str = Field(..., description="Provider: openai, anthropic, mistral, custom")
    prompt: str = Field(..., description="User prompt")
    response: str = Field(..., description="LLM response")
    prompt_tokens: int = Field(default=0, description="Number of prompt tokens")
    completion_tokens: int = Field(default=0, description="Number of completion tokens")
    latency_ms: float = Field(..., description="Response latency in milliseconds")
    cost_usd: Optional[float] = Field(None, description="Cost in USD")
    session_id: Optional[str] = Field(None, description="Session ID for multi-turn conversations")
    metadata: Optional[Dict[str, Any]] = Field(None, description="Additional metadata")
    user_feedback: Optional[str] = Field(None, description="User feedback: thumbs_up, thumbs_down")
    flagged: Optional[bool] = Field(False, description="User-reported issue")


class LLMLogResponse(BaseModel):
    log_id: int
    model_id: str
    received: bool
    fidelity_score: float
    distortions: List[str]


class LLMMetricsResponse(BaseModel):
    model_id: str
    window: str
    total_requests: int
    total_cost_usd: float
    avg_latency_ms: float
    p95_latency_ms: float
    avg_prompt_tokens: float
    avg_completion_tokens: float
    thumbs_up_rate: Optional[float]
    flagged_rate: Optional[float]
    cost_trend: str
    latency_trend: str
    quality_trend: str


_llm_logs_store: List[Dict[str, Any]] = []


def _hash_text(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


# (Removed legacy _verify_api_key)


@router.post("/llm/log", response_model=LLMLogResponse)
@limiter.limit("20/minute")
async def log_llm_inference(
    request: Request,
    log: LLMLogRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    global _llm_logs_store

    # Redact sensitive data before hashing/logging
    redacted_prompt = redact_pii(request.prompt)
    redacted_response = redact_pii(request.response)

    log_entry = {
        "id": len(_llm_logs_store) + 1,
        "model_id": request.model_id,
        "provider": request.provider,
        "prompt_hash": _hash_text(redacted_prompt) if redacted_prompt else None,
        "response_hash": _hash_text(redacted_response) if redacted_response else None,
        "prompt_tokens": request.prompt_tokens,
        "completion_tokens": request.completion_tokens,
        "latency_ms": request.latency_ms,
        "cost_usd": request.cost_usd,
        "session_id": request.session_id,
        "user_feedback": request.user_feedback,
        "flagged": request.flagged,
        "metadata": request.metadata,
        "created_at": datetime.utcnow(),
        "fidelity_score": 1.0,
        "distortions": []
    }

    # --- Linguistic Fidelity (Reflexive Observation) ---
    guard_result = guardrail_service.validate_request({"prompt": request.response}, data_type="llm")
    if not guard_result.safe:
        log_entry["fidelity_score"] = 0.5 if guard_result.violations else 1.0
        log_entry["distortions"] = guard_result.violations

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute("""
                    INSERT INTO llm_logs (
                        model_id, provider, prompt_hash, response_hash,
                        prompt_tokens, completion_tokens, latency_ms, cost_usd,
                        session_id, user_feedback, flagged, metadata,
                        fidelity_score, distortions
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
                    ) RETURNING id
                """, (
                    request.model_id, request.provider,
                    log_entry["prompt_hash"], log_entry["response_hash"],
                    request.prompt_tokens, request.completion_tokens,
                    request.latency_ms, request.cost_usd,
                    request.session_id, request.user_feedback,
                    request.flagged, str(request.metadata) if request.metadata else None,
                    log_entry["fidelity_score"], json.dumps(log_entry["distortions"])
                ))
                result = cursor.fetchone()
                conn.commit()
                cursor.close()
                conn.close()
                if result:
                    log_entry["id"] = result["id"]
            except Exception as e:
                logger.error("llm_log_insert_failed: %s", e)

    _llm_logs_store.append(log_entry)
    return LLMLogResponse(
        log_id=log_entry["id"], 
        model_id=request.model_id, 
        received=True,
        fidelity_score=log_entry["fidelity_score"],
        distortions=log_entry["distortions"]
    )


@router.get("/llm/{model_id}/metrics", response_model=LLMMetricsResponse)
async def get_llm_metrics(
    model_id: str,
    window: str = "24h",
    auth: dict = Depends(verify_api_key_or_token),
):
    now = datetime.utcnow()
    if window == "1h":
        start = now - timedelta(hours=1)
    elif window == "6h":
        start = now - timedelta(hours=6)
    elif window == "24h":
        start = now - timedelta(days=1)
    elif window == "7d":
        start = now - timedelta(days=7)
    elif window == "30d":
        start = now - timedelta(days=30)
    else:
        start = now - timedelta(days=1)

    model_logs = [l for l in _llm_logs_store if l.get("model_id") == model_id and l.get("created_at", now) >= start]

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT 
                        COUNT(*) as total_requests,
                        COALESCE(SUM(cost_usd), 0) as total_cost,
                        COALESCE(AVG(latency_ms), 0) as avg_latency,
                        PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency_ms) as p95_latency,
                        COALESCE(AVG(prompt_tokens), 0) as avg_prompt_tokens,
                        COALESCE(AVG(completion_tokens), 0) as avg_completion_tokens,
                        COALESCE(AVG(fidelity_score), 1.0) as avg_fidelity,
                        json_agg(distortions) as all_distortions
                    FROM llm_logs 
                    WHERE model_id = %s AND created_at >= %s
                """, (model_id, start))
                result = cursor.fetchone()
                if result:
                    model_logs = [{
                        "total_requests": result[0] or 0,
                        "total_cost_usd": float(result[1] or 0),
                        "avg_latency_ms": float(result[2] or 0),
                        "p95_latency_ms": float(result[3] or 0) if result[3] else 0,
                        "avg_prompt_tokens": float(result[4] or 0),
                        "avg_completion_tokens": float(result[5] or 0),
                        "avg_fidelity_score": float(result[6] or 1.0),
                        "all_distortions": result[7] if result[7] else []
                    }]
                conn.close()
            except Exception as e:
                logger.error("llm_metrics_query_failed: %s", e)

    if not model_logs:
        return LLMMetricsResponse(
            model_id=model_id,
            window=window,
            total_requests=0,
            total_cost_usd=0,
            avg_latency_ms=0,
            p95_latency_ms=0,
            avg_prompt_tokens=0,
            avg_completion_tokens=0,
            thumbs_up_rate=None,
            flagged_rate=None,
            cost_trend="stable",
            latency_trend="stable",
            quality_trend="stable",
        )

    total_requests = len(model_logs)
    total_cost = sum(l.get("cost_usd", 0) or 0 for l in model_logs)
    latencies = [l.get("latency_ms", 0) for l in model_logs]
    avg_latency = sum(latencies) / total_requests if total_requests else 0
    p95_latency = sorted(latencies)[int(total_requests * 0.95)] if total_requests > 0 else 0

    feedback_logs = [l for l in model_logs if l.get("user_feedback")]
    thumbs_up_count = len([l for l in feedback_logs if l.get("user_feedback") == "thumbs_up"])
    thumbs_up_rate = thumbs_up_count / len(feedback_logs) if feedback_logs else None

    flagged_count = len([l for l in model_logs if l.get("flagged")])
    flagged_rate = flagged_count / total_requests if total_requests else None

    return LLMMetricsResponse(
        model_id=model_id,
        window=window,
        total_requests=total_requests,
        total_cost_usd=round(total_cost, 4),
        avg_latency_ms=round(avg_latency, 2),
        p95_latency_ms=round(p95_latency, 2),
        avg_prompt_tokens=round(sum(l.get("prompt_tokens", 0) for l in model_logs) / total_requests, 1),
        avg_completion_tokens=round(sum(l.get("completion_tokens", 0) for l in model_logs) / total_requests, 1),
        avg_fidelity_score=round(sum(l.get("fidelity_score", 1.0) for l in model_logs) / total_requests, 2),
        distortions_count={d: sum(1 for l in model_logs if d in l.get("distortions", [])) for d in ["Toxicity", "PII", "Hallucination"]}, # Example aggregation
        thumbs_up_rate=round(thumbs_up_rate, 3) if thumbs_up_rate else None,
        flagged_rate=round(flagged_rate, 3) if flagged_rate else None,
        cost_trend="stable",
        latency_trend="stable",
        quality_trend="stable",
    )


@router.get("/llm/logs", response_model=List[LLMLogEntry])
@limiter.limit("30/minute")
async def list_llm_logs(
    request: Request,
    model_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    auth: dict = Depends(verify_api_key_or_token),
):
    """List recent LLM inference logs with fidelity data."""
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                query = "SELECT * FROM llm_logs"
                params = []
                if model_id:
                    query += " WHERE model_id = %s"
                    params.append(model_id)
                
                query += " ORDER BY created_at DESC LIMIT %s OFFSET %s"
                params.extend([limit, offset])
                
                cursor.execute(query, tuple(params))
                results = cursor.fetchall()
                conn.close()
                return results
            except Exception as e:
                logger.error("llm_logs_query_failed: %s", e)
    
    # Fallback to in-memory store
    logs = _llm_logs_store
    if model_id:
        logs = [l for l in logs if l.get("model_id") == model_id]
    
    return sorted(logs, key=lambda x: x.get("created_at", datetime.min), reverse=True)[offset:offset+limit]


@router.get("/llm/models")
async def list_llm_models(auth: dict = Depends(verify_api_key_or_token)):
    model_ids = list(set(l.get("model_id") for l in _llm_logs_store if l.get("model_id")))
    if not model_ids:
        model_ids = ["gpt-4-customer-support", "claude-support-bot"]
    return {"models": model_ids, "total": len(model_ids)}