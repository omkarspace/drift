import logging

from fastapi import APIRouter, Depends

from app.schemas.embeddings import (
    EmbeddingProjectionRequest,
    EmbeddingProjectionResponse,
    EmbeddingDriftScoreRequest,
    EmbeddingDriftScoreResponse,
)
from app.services.embedding_drift import project_embeddings, compute_embedding_drift
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/embeddings", tags=["Embedding Drift"])


@router.post("/project", response_model=EmbeddingProjectionResponse)
async def project_embedding(
    req: EmbeddingProjectionRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    points = [p.model_dump() for p in req.points]
    result = await project_embeddings(
        points=points,
        method=req.method,
        n_components=req.n_components,
    )
    return result


@router.post("/drift", response_model=EmbeddingDriftScoreResponse)
async def embedding_drift_score(
    req: EmbeddingDriftScoreRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    result = await compute_embedding_drift(
        reference=req.reference,
        production=req.production,
        method=req.method,
        threshold=0.05,
    )
    return result
