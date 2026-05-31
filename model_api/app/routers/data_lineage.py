from datetime import datetime
from typing import List, Dict, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.audit import log_action
from app.security import verify_api_key_or_token
from app.security import require_roles


import json
import os

router = APIRouter(prefix="/data-lineage", tags=["DataLineage"])

LINEAGE_PATH = "/app/data/lineage.json"


class DataLineageLogRequest(BaseModel):
    source_dataset: str = Field(..., description="Source dataset name")
    target_dataset: str = Field(..., description="Target dataset name or artifact")
    operation: str = Field(..., description="Operation (transform, merge, etc.)")
    timestamp: str | None = Field(None, description="ISO timestamp of operation")
    metadata: Dict[str, Any] | None = Field(default_factory=dict)


class DataLineageLogResponse(BaseModel):
    lineage_id: str
    logged_at: str
    source_dataset: str
    target_dataset: str
    operation: str


def _ensure_lineage_store():
    # Ensure the lineage JSON file exists
    directory = os.path.dirname(LINEAGE_PATH)
    os.makedirs(directory, exist_ok=True)
    if not os.path.exists(LINEAGE_PATH):
        with open(LINEAGE_PATH, "w", encoding="utf-8") as f:
            json.dump([], f)


def _load_lineage() -> List[Dict[str, Any]]:
    _ensure_lineage_store()
    with open(LINEAGE_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_lineage(data: List[Dict[str, Any]]):
    with open(LINEAGE_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


@router.post("/log", response_model=DataLineageLogResponse)
async def log_lineage(
    req: DataLineageLogRequest,
    role: str = Depends(require_roles(["admin", "ml_engineer", "ops"])),
):
    # Log and persist lineage information
    lineage = _load_lineage()
    lineage_id = str(len(lineage) + 1)
    entry = {
        "lineage_id": lineage_id,
        "source_dataset": req.source_dataset,
        "target_dataset": req.target_dataset,
        "operation": req.operation,
        "timestamp": req.timestamp or datetime.utcnow().isoformat(),
        "metadata": req.metadata or {},
        "logged_at": datetime.utcnow().isoformat(),
        "role": role,
    }
    lineage.append(entry)
    _save_lineage(lineage)
    log_action(
        action="data_lineage_log",
        user=None,
        user_role=role,
        resource=req.source_dataset,
        details={
            "lineage_id": lineage_id,
            "source_dataset": req.source_dataset,
            "target_dataset": req.target_dataset,
            "operation": req.operation,
        },
    )
    return DataLineageLogResponse(
        lineage_id=lineage_id,
        logged_at=entry["logged_at"],
        source_dataset=req.source_dataset,
        target_dataset=req.target_dataset,
        operation=req.operation,
    )


@router.get("/list")
async def list_lineage(
    role: str = Depends(
        require_roles(["admin", "ops", "ml_engineer", "data_scientist"])
    ),
    auth: dict = Depends(verify_api_key_or_token),
):
    log_action(action="data_lineage_list", user=None, user_role=role, details={})
    lineage = _load_lineage()
    return {"count": len(lineage), "lineage": lineage}
