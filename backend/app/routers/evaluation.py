import logging

from fastapi import APIRouter, Depends, HTTPException

from app.schemas.evaluation import (
    EvalRunRequest,
    EvalRunResponse,
    EvalMetricsResponse,
    DatasetCreateRequest,
    DatasetCaseAddRequest,
    DatasetResponse,
)
from app.services.evaluation import (
    run_evaluation,
    get_evaluator_list,
    create_dataset,
    get_dataset,
    add_dataset_cases,
    list_datasets,
    list_runs,
)
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/evaluation", tags=["Evaluation"])


@router.post("/run", response_model=EvalRunResponse)
async def run_eval(
    req: EvalRunRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    cases = [c.model_dump() for c in req.cases]
    result = await run_evaluation(
        suite_name=req.suite_name,
        evaluator_names=req.evaluators,
        cases=cases,
        judge_model=req.judge_model or "gpt-4o-mini",
        judge_api_key=req.judge_api_key,
        judge_base_url=req.judge_base_url,
        threshold=req.threshold or 0.5,
    )
    return result


@router.get("/runs")
async def list_eval_runs(
    limit: int = 50,
    auth: dict = Depends(verify_api_key_or_token),
):
    """List persisted evaluation runs ordered newest-first."""
    return list_runs(limit=min(max(limit, 1), 200))


@router.get("/metrics", response_model=EvalMetricsResponse)
async def list_metrics(
    auth: dict = Depends(verify_api_key_or_token),
):
    return EvalMetricsResponse(evaluators=get_evaluator_list())


@router.post("/datasets", response_model=DatasetResponse)
async def create_eval_dataset(
    req: DatasetCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    cases = [c.model_dump() for c in req.cases]
    ds = create_dataset(req.name, req.description, cases)
    return DatasetResponse(
        id=ds["id"],
        name=ds["name"],
        description=ds.get("description"),
        case_count=len(ds["cases"]),
        created_at=ds["created_at"],
    )


@router.get("/datasets", response_model=list[DatasetResponse])
async def list_eval_datasets(
    auth: dict = Depends(verify_api_key_or_token),
):
    return [
        DatasetResponse(
            id=d["id"],
            name=d["name"],
            description=d.get("description"),
            case_count=d["case_count"],
            created_at=d["created_at"],
        )
        for d in list_datasets()
    ]


@router.get("/datasets/{dataset_id}", response_model=DatasetResponse)
async def get_eval_dataset(
    dataset_id: str,
    auth: dict = Depends(verify_api_key_or_token),
):
    ds = get_dataset(dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return DatasetResponse(
        id=ds["id"],
        name=ds["name"],
        description=ds.get("description"),
        case_count=len(ds["cases"]),
        created_at=ds["created_at"],
    )


@router.post("/datasets/{dataset_id}/cases")
async def add_dataset_cases_endpoint(
    dataset_id: str,
    req: DatasetCaseAddRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    cases = [c.model_dump() for c in req.cases]
    ds = add_dataset_cases(dataset_id, cases)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return {"id": ds["id"], "case_count": len(ds["cases"]), "added": len(cases)}
