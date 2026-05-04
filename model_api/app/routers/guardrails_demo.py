from fastapi import APIRouter

from app.guardrails import guardrail_service

router = APIRouter(prefix="/guardrails", tags=["Guardrails"])


@router.post("/check")
async def check_guardrails(payload: dict, data_type: str = "tabular"):
    # Expect payload to contain numeric feature values for tabular data
    features = payload.get("features", payload)
    result = guardrail_service.validate_request(features, data_type=data_type)
    return {
        "safe": result.safe,
        "violations": result.violations,
        "metadata": result.metadata,
    }
