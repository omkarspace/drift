import logging

from fastapi import APIRouter, Depends, HTTPException

from app.schemas.prompts import (
    PromptCreateRequest,
    PromptVersionCreateRequest,
    PromptResponse,
    PromptSummaryResponse,
    PromptVersionResponse,
    PromptDiffRequest,
    PromptDiffResponse,
)
from app.services.prompt_registry import (
    create_prompt,
    get_prompt,
    list_prompts,
    create_version,
    diff_versions,
)
from app.security import verify_api_key_or_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/prompts", tags=["Prompt Registry"])


@router.post("", response_model=PromptResponse, status_code=201)
async def create_new_prompt(
    req: PromptCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    try:
        prompt = await create_prompt(req.name, req.description, req.template, req.tags)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return _prompt_to_response(prompt)


@router.get("", response_model=list[PromptSummaryResponse])
async def list_all_prompts(
    auth: dict = Depends(verify_api_key_or_token),
):
    prompts = await list_prompts()
    return [
        PromptSummaryResponse(
            id=p["id"],
            name=p["name"],
            description=p["description"],
            tags=p["tags"],
            current_version=p["current_version"],
            version_count=p["version_count"],
            created_at=p["created_at"],
            updated_at=p["updated_at"],
        )
        for p in prompts
    ]


@router.get("/{prompt_id}", response_model=PromptResponse)
async def get_single_prompt(
    prompt_id: str,
    auth: dict = Depends(verify_api_key_or_token),
):
    prompt = await get_prompt(prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return _prompt_to_response(prompt)


@router.post(
    "/{prompt_id}/versions", response_model=PromptVersionResponse, status_code=201
)
async def create_prompt_version(
    prompt_id: str,
    req: PromptVersionCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    try:
        version = await create_version(
            prompt_id, req.template, req.commit_message, req.tags, req.auto_eval
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return PromptVersionResponse(
        version=version["version"],
        template=version["template"],
        commit_message=version.get("commit_message"),
        tags=version.get("tags"),
        created_at=version["created_at"],
        eval_results=version.get("eval_results"),
    )


@router.post("/diff", response_model=PromptDiffResponse)
async def prompt_diff(
    req: PromptDiffRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    try:
        result = await diff_versions(req.prompt_id, req.from_version, req.to_version)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return PromptDiffResponse(**result)


def _prompt_to_response(prompt: dict) -> PromptResponse:
    return PromptResponse(
        id=prompt["id"],
        name=prompt["name"],
        description=prompt.get("description") or None,
        tags=prompt.get("tags"),
        current_version=prompt["current_version"],
        versions=[
            PromptVersionResponse(
                version=v["version"],
                template=v["template"],
                commit_message=v.get("commit_message"),
                tags=v.get("tags"),
                created_at=v["created_at"],
                eval_results=v.get("eval_results"),
            )
            for v in prompt["versions"]
        ],
        created_at=prompt["created_at"],
        updated_at=prompt["updated_at"],
    )
