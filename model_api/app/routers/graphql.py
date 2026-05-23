"""
GraphQL API for Darpan.
Alternative to REST for complex queries.
"""

import logging
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Body
from pydantic import BaseModel, Field
import strawberry

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/graphql", tags=["GraphQL"])


# Strawberry types for GraphQL
@strawberry.type
class Model:
    id: str
    name: str
    type: str
    framework: str
    status: str
    drift_score: Optional[float]
    created_at: str


@strawberry.type
class Reflection:
    id: str
    model_id: str
    prediction: str
    features: str
    actual: Optional[str]
    timestamp: str


@strawberry.type
class Alert:
    id: str
    model_id: str
    type: str
    severity: str
    message: str
    acknowledged: bool
    created_at: str


@strawberry.type
class DriftStatus:
    model_id: str
    score: float
    status: str
    checked_at: str


@strawberry.type
class HealthStatus:
    overall_status: str
    score: float
    version: str


@strawberry.input
class ReflectionInput:
    model_id: str
    prediction: str
    features: str
    actual: Optional[str] = None


# Resolvers
@strawberry.type
class Query:
    @strawberry.field
    def models(self, status: Optional[str] = None) -> List[Model]:
        # Mock response
        return [
            Model(
                id="1",
                name="Churn Prediction",
                type="Classification",
                framework="sklearn",
                status="active",
                drift_score=0.12,
                created_at="2024-01-01T00:00:00Z"
            )
        ]
    
    @strawberry.field
    def model(self, id: str) -> Optional[Model]:
        return Model(
            id=id,
            name="Churn Prediction",
            type="Classification",
            framework="sklearn",
            status="active",
            drift_score=0.12,
            created_at="2024-01-01T00:00:00Z"
        )
    
    @strawberry.field
    def reflections(
        self,
        model_id: str,
        limit: int = 100,
        offset: int = 0
    ) -> List[Reflection]:
        return [
            Reflection(
                id="1",
                model_id=model_id,
                prediction='{"class": "churn"}',
                features='{"age": 35}',
                actual='{"class": "churn"}',
                timestamp="2024-01-01T00:00:00Z"
            )
        ]
    
    @strawberry.field
    def drift(self, model_id: str) -> DriftStatus:
        return DriftStatus(
            model_id=model_id,
            score=0.15,
            status="ok",
            checked_at="2024-01-01T00:00:00Z"
        )
    
    @strawberry.field
    def alerts(
        self,
        model_id: Optional[str] = None,
        severity: Optional[str] = None
    ) -> List[Alert]:
        return [
            Alert(
                id="1",
                model_id="1",
                type="drift_detected",
                severity="warning",
                message="Drift score exceeded threshold",
                acknowledged=False,
                created_at="2024-01-01T00:00:00Z"
            )
        ]
    
    @strawberry.field
    def health(self) -> HealthStatus:
        return HealthStatus(
            overall_status="healthy",
            score=0.95,
            version="1.0.0"
        )


@strawberry.type
class Mutation:
    @strawberry.field
    def log_reflection(self, reflection: ReflectionInput) -> Reflection:
        return Reflection(
            id="new",
            model_id=reflection.model_id,
            prediction=reflection.prediction,
            features=reflection.features,
            actual=reflection.actual,
            timestamp=datetime.now().isoformat()
        )
    
    @strawberry.field
    def acknowledge_alert(self, alert_id: str) -> Alert:
        return Alert(
            id=alert_id,
            model_id="1",
            type="drift_detected",
            severity="warning",
            message="Drift score exceeded threshold",
            acknowledged=True,
            created_at="2024-01-01T00:00:00Z"
        )


# Create GraphQL schema
schema = strawberry.Schema(query=Query, mutation=Mutation)


# FastAPI endpoint
@router.get("")
async def graphql_get():
    """GraphQL GET endpoint."""
    return {"message": "Use POST for GraphQL queries"}


@router.post("")
async def graphql_post(query: str = Body(..., description="GraphQL query")):
    """Execute GraphQL query."""
    try:
        result = schema.execute_sync(query)
        return {"data": result.data, "errors": result.errors}
    except Exception as e:
        logger.error(f"GraphQL error: {e}")
        return {"errors": [{"message": str(e)}]}