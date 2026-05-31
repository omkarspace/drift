from fastapi import APIRouter, Depends

from app.guardrails import guardrail_service

from app.security import require_roles

router = APIRouter(prefix="/guardrails", tags=["Guardrails"])


@router.post("/check")
async def check_guardrails(
    payload: dict,
    data_type: str = "tabular",
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
):
    # Expect payload to contain numeric feature values for tabular data
    features = payload.get("features", payload)
    result = guardrail_service.validate_request(features, data_type=data_type)
    return {
        "safe": result.safe,
        "violations": result.violations,
        "metadata": result.metadata,
    }
