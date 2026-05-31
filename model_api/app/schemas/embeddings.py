from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict
from pydantic.alias_generators import to_camel


class EmbeddingPoint(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str = Field(..., description="Unique point identifier")
    vector: List[float] = Field(..., description="Raw embedding vector")
    label: Optional[str] = Field(None, description="Label / class for coloring")
    timestamp: Optional[str] = Field(
        None, description="ISO timestamp for temporal coloring"
    )
    metadata: Optional[Dict[str, Any]] = Field(None, description="Arbitrary metadata")


class EmbeddingProjectionRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    points: List[EmbeddingPoint] = Field(
        ..., description="Embedding points to project", max_length=10000
    )
    method: str = Field(default="pca", description="Projection method: pca, umap, tsne")
    n_components: int = Field(
        default=2, ge=2, le=3, description="Output dimensions (2 or 3)"
    )


class ProjectedPoint(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    x: float
    y: float
    z: Optional[float] = None
    label: Optional[str] = None
    timestamp: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class EmbeddingProjectionResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    method: str
    n_components: int
    points: List[ProjectedPoint]
    explained_variance: Optional[List[float]] = None


class EmbeddingDriftScoreRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    reference: List[List[float]] = Field(..., description="Reference embedding set")
    production: List[List[float]] = Field(..., description="Production embedding set")
    method: str = Field(default="mmd", description="Drift method: mmd, energy, cosine")


class EmbeddingDriftScoreResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    drift_score: float
    p_value: Optional[float] = None
    method: str
    threshold: float
    drifted: bool
