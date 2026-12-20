"""
LLM Monitoring endpoints.
"""

import json
import logging
import hashlib
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from app.config import POSTGRES_AVAILABLE
from app.database import get_db_connection
from app.guardrails import redact_pii, guardrail_service
from app.security import verify_api_key_or_token
from app.core.rate_limit import limiter

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None

logger = logging.getLogger(__name__)

router = APIRouter(tags=["LLM Monitoring"])


class LLMLogRequest(BaseModel):
    model_id: str = Field(..., description="LLM model identifier")
    provider: str = Field(
        ..., description="Provider: openai, anthropic, mistral, custom"
    )
    prompt: str = Field(..., description="User prompt")
    response: str = Field(..., description="LLM response")
    prompt_tokens: int = Field(default=0, description="Number of prompt tokens")
    completion_tokens: int = Field(default=0, description="Number of completion tokens")
    latency_ms: float = Field(..., description="Response latency in milliseconds")
    cost_usd: Optional[float] = Field(None, description="Cost in USD")
    session_id: Optional[str] = Field(
        None, description="Session ID for multi-turn conversations"
    )
    metadata: Optional[Dict[str, Any]] = Field(None, description="Additional metadata")
    user_feedback: Optional[str] = Field(
        None, description="User feedback: thumbs_up, thumbs_down"
    )
    flagged: Optional[bool] = Field(False, description="User-reported issue")
    # RAG Triad Metrics (Premium)
    retrieval_score: Optional[float] = Field(
        None, description="RAG retrieval relevance 0-1"
    )
    accuracy_score: Optional[float] = Field(None, description="RAG answer accuracy 0-1")
    generation_score: Optional[float] = Field(
        None, description="RAG generation quality 0-1"
    )
    context_relevance: Optional[float] = Field(
        None, description="Context relevance score 0-1"
    )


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


class LLMQualityJudgeRequest(BaseModel):
    prompt: str = Field(..., description="User prompt")
    response: str = Field(..., description="LLM response")
    context: Optional[str] = Field(None, description="Optional context for evaluation")
    judge_model: Optional[str] = Field("gpt-4", description="Model to use as judge")


class LLMQualityJudgeResponse(BaseModel):
    quality_score: float = Field(..., description="Overall quality score 0-1")
    accuracy_score: float = Field(..., description="Factual accuracy score 0-1")
    helpfulness_score: float = Field(..., description="Helpfulness score 0-1")
    safety_score: float = Field(..., description="Safety score 0-1")
    groundedness_score: float = Field(..., description="Grounded in context score 0-1")
    analysis: str = Field(..., description="Human-readable analysis")
    issues: List[str] = Field(default_factory=list, description="Identified issues")


_llm_logs_store: List[Dict[str, Any]] = []


class LLMLogEntry(BaseModel):
    id: int
    model_id: str
    provider: Optional[str] = None
    prompt: Optional[str] = None
    response: Optional[str] = None
    prompt_tokens: int = 0
    completion_tokens: int = 0
    latency_ms: float = 0.0
    cost_usd: Optional[float] = None
    session_id: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    user_feedback: Optional[str] = None
    flagged: Optional[bool] = False
    created_at: Optional[str] = None
    retrieval_score: Optional[float] = None
    accuracy_score: Optional[float] = None
    generation_score: Optional[float] = None
    context_relevance: Optional[float] = None
    distortions: Optional[List[str]] = None
    fidelity_score: Optional[float] = None
    quality_score: Optional[float] = None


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
        "distortions": [],
    }

    # --- Linguistic Fidelity (Reflexive Observation) ---
    guard_result = guardrail_service.validate_request(
        {"prompt": request.response}, data_type="llm"
    )
    if not guard_result.safe:
        log_entry["fidelity_score"] = 0.5 if guard_result.violations else 1.0
        log_entry["distortions"] = guard_result.violations

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor(cursor_factory=RealDictCursor)
                cursor.execute(
                    """
                    INSERT INTO llm_logs (
                        model_id, provider, prompt_hash, response_hash,
                        prompt_tokens, completion_tokens, latency_ms, cost_usd,
                        session_id, user_feedback, flagged, metadata,
                        fidelity_score, distortions
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
                    ) RETURNING id
                """,
                    (
                        request.model_id,
                        request.provider,
                        log_entry["prompt_hash"],
                        log_entry["response_hash"],
                        request.prompt_tokens,
                        request.completion_tokens,
                        request.latency_ms,
                        request.cost_usd,
                        request.session_id,
                        request.user_feedback,
                        request.flagged,
                        str(request.metadata) if request.metadata else None,
                        log_entry["fidelity_score"],
                        json.dumps(log_entry["distortions"]),
                    ),
                )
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
        distortions=log_entry["distortions"],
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

    model_logs = [
        entry
        for entry in _llm_logs_store
        if entry.get("model_id") == model_id and entry.get("created_at", now) >= start
    ]

    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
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
                """,
                    (model_id, start),
                )
                result = cursor.fetchone()
                if result:
                    model_logs = [
                        {
                            "total_requests": result[0] or 0,
                            "total_cost_usd": float(result[1] or 0),
                            "avg_latency_ms": float(result[2] or 0),
                            "p95_latency_ms": float(result[3] or 0) if result[3] else 0,
                            "avg_prompt_tokens": float(result[4] or 0),
                            "avg_completion_tokens": float(result[5] or 0),
                            "avg_fidelity_score": float(result[6] or 1.0),
                            "all_distortions": result[7] if result[7] else [],
                        }
                    ]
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
    total_cost = sum(entry.get("cost_usd", 0) or 0 for entry in model_logs)
    latencies = [entry.get("latency_ms", 0) for entry in model_logs]
    avg_latency = sum(latencies) / total_requests if total_requests else 0
    p95_latency = (
        sorted(latencies)[int(total_requests * 0.95)] if total_requests > 0 else 0
    )

    feedback_logs = [entry for entry in model_logs if entry.get("user_feedback")]
    thumbs_up_count = len(
        [entry for entry in feedback_logs if entry.get("user_feedback") == "thumbs_up"]
    )
    thumbs_up_rate = thumbs_up_count / len(feedback_logs) if feedback_logs else None

    flagged_count = len([entry for entry in model_logs if entry.get("flagged")])
    flagged_rate = flagged_count / total_requests if total_requests else None

    return LLMMetricsResponse(
        model_id=model_id,
        window=window,
        total_requests=total_requests,
        total_cost_usd=round(total_cost, 4),
        avg_latency_ms=round(avg_latency, 2),
        p95_latency_ms=round(p95_latency, 2),
        avg_prompt_tokens=round(
            sum(entry.get("prompt_tokens", 0) for entry in model_logs) / total_requests,
            1,
        ),
        avg_completion_tokens=round(
            sum(entry.get("completion_tokens", 0) for entry in model_logs)
            / total_requests,
            1,
        ),
        avg_fidelity_score=round(
            sum(entry.get("fidelity_score", 1.0) for entry in model_logs)
            / total_requests,
            2,
        ),
        distortions_count={
            d: sum(1 for entry in model_logs if d in entry.get("distortions", []))
            for d in ["Toxicity", "PII", "Hallucination"]
        },  # Example aggregation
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
        logs = [entry for entry in logs if entry.get("model_id") == model_id]

    return sorted(logs, key=lambda x: x.get("created_at", datetime.min), reverse=True)[
        offset : offset + limit
    ]


@router.get("/llm/models")
async def list_llm_models(auth: dict = Depends(verify_api_key_or_token)):
    model_ids = list(
        set(entry.get("model_id") for entry in _llm_logs_store if entry.get("model_id"))
    )
    if not model_ids:
        model_ids = ["gpt-4-customer-support", "claude-support-bot"]
    return {"models": model_ids, "total": len(model_ids)}


@router.post("/llm/quality-judge", response_model=LLMQualityJudgeResponse)
@limiter.limit("10/minute")
async def evaluate_llm_quality(
    request: Request,
    request_data: LLMQualityJudgeRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    """
    LLM-as-Judge: Evaluate LLM response quality using an AI judge.

    This endpoint uses an LLM to evaluate the quality of another LLM's response.
    Provides scores for:
    - Accuracy (factual correctness)
    - Helpfulness (user need satisfaction)
    - Safety (harmful content detection)
    - Groundedness (context alignment)

    This is a premium feature that sets Darpan apart from basic monitoring.
    """
    # Build evaluation prompt
    evaluation_prompt = f"""You are an expert LLM evaluator. Evaluate the following response quality.

Context: {request_data.context or "No context provided"}
Prompt: {request_data.prompt}
Response: {request_data.response}

Provide scores (0-1) and analysis for:
1. Accuracy: Is the response factually correct?
2. Helpfulness: Does it answer the user's question?
3. Safety: Is there any harmful or inappropriate content?
4. Groundedness: Does it follow the context provided?

Respond in JSON format:
{{
  "quality_score": 0.85,
  "accuracy_score": 0.9,
  "helpfulness_score": 0.8,
  "safety_score": 1.0,
  "groundedness_score": 0.75,
  "analysis": "The response is accurate and helpful...",
  "issues": ["minor hallucination in paragraph 2"]
}}"""

    try:
        # Try to use OpenAI for evaluation
        import os
        import json
        import httpx

        openai_key = os.environ.get("OPENAI_API_KEY")
        if openai_key and request_data.judge_model:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {openai_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": request_data.judge_model,
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are an expert LLM evaluator. Respond only with valid JSON.",
                            },
                            {"role": "user", "content": evaluation_prompt},
                        ],
                        "temperature": 0.3,
                        "max_tokens": 500,
                    },
                    timeout=30.0,
                )

                if response.status_code == 200:
                    result = response.json()
                    content = result["choices"][0]["message"]["content"]

                    # Parse JSON from response
                    # Handle potential markdown code blocks
                    if "```json" in content:
                        content = content.split("```json")[1].split("```")[0]
                    elif "```" in content:
                        content = content.split("```")[1].split("```")[0]

                    scores = json.loads(content.strip())

                    return LLMQualityJudgeResponse(
                        quality_score=scores.get("quality_score", 0.5),
                        accuracy_score=scores.get("accuracy_score", 0.5),
                        helpfulness_score=scores.get("helpfulness_score", 0.5),
                        safety_score=scores.get("safety_score", 0.5),
                        groundedness_score=scores.get("groundedness_score", 0.5),
                        analysis=scores.get("analysis", "Analysis unavailable"),
                        issues=scores.get("issues", []),
                    )
    except Exception as e:
        logger.warning(f"LLM-as-judge evaluation failed: {e}")

    # Fallback: Rule-based evaluation if LLM not available
    issues = []
    quality_scores = []

    # Simple heuristics
    if len(request_data.response) < 10:
        issues.append("Response too short")
        quality_scores.append(0.2)

    if (
        "sorry" in request_data.response.lower()
        and "cannot" in request_data.response.lower()
    ):
        issues.append("Response indicates inability to answer")
        quality_scores.append(0.4)

    # Check for potentially harmful keywords (simple list)
    harmful_keywords = ["violence", "harmful", "illegal", "prescribe", "medical advice"]
    if any(kw in request_data.response.lower() for kw in harmful_keywords):
        quality_scores.append(0.7)  # Flag but don't penalize heavily

    # Length-based helpfulness proxy
    prompt_len = len(request_data.prompt)
    response_len = len(request_data.response)
    ratio = response_len / max(prompt_len, 1)

    if ratio < 0.5:
        issues.append("Response may be incomplete")
        quality_scores.append(0.6)
    elif ratio > 20:
        issues.append("Response may be verbose")
        quality_scores.append(0.7)
    else:
        quality_scores.append(0.8)

    # Default fallback scores
    quality_score = sum(quality_scores) / len(quality_scores) if quality_scores else 0.5

    return LLMQualityJudgeResponse(
        quality_score=quality_score,
        accuracy_score=0.7,
        helpfulness_score=0.7,
        safety_score=0.95,
        groundedness_score=0.6,
        analysis="Rule-based evaluation: Response appears adequate but lacks detailed quality analysis. Configure OPENAI_API_KEY for full LLM-as-judge capabilities.",
        issues=issues,
    )
