from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from pydantic import BaseModel
from datetime import datetime

from app.db.database import DatabaseManager
from app.models.database import DataResidencyConfig
from app.security import require_roles

router = APIRouter(prefix="/api/v1/data-residency", tags=["DataResidency"])

SUPPORTED_REGIONS = ["us-east-1", "us-west-2", "eu-central-1", "ap-southeast-1"]


class ResidencyConfigOut(BaseModel):
    workspace_id: int
    preferred_region: str
    compliance_standard: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class ResidencyConfigUpdate(BaseModel):
    preferred_region: str
    compliance_standard: Optional[str] = None


@router.get("/config", response_model=ResidencyConfigOut)
async def get_residency_config(
    workspace_id: int,
    role=Depends(require_roles(["admin", "ops"])),
):
    with DatabaseManager.get_session() as session:
        config = (
            session.query(DataResidencyConfig)
            .filter(DataResidencyConfig.workspace_id == workspace_id)
            .first()
        )
    if not config:
        raise HTTPException(
            status_code=404, detail="No residency config found for this workspace"
        )
    return config


@router.put("/config", response_model=ResidencyConfigOut)
async def update_residency_config(
    workspace_id: int,
    body: ResidencyConfigUpdate,
    role=Depends(require_roles(["admin"])),
):
    if body.preferred_region not in SUPPORTED_REGIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported region. Supported: {', '.join(SUPPORTED_REGIONS)}",
        )

    with DatabaseManager.get_session() as session:
        config = (
            session.query(DataResidencyConfig)
            .filter(DataResidencyConfig.workspace_id == workspace_id)
            .first()
        )
        if config:
            config.preferred_region = body.preferred_region
            config.compliance_standard = body.compliance_standard
        else:
            config = DataResidencyConfig(
                workspace_id=workspace_id,
                preferred_region=body.preferred_region,
                compliance_standard=body.compliance_standard,
            )
            session.add(config)

    return config


@router.get("/regions")
async def list_supported_regions(
    role=Depends(require_roles(["admin", "ops", "data_scientist"])),
):
    return {"regions": SUPPORTED_REGIONS}
