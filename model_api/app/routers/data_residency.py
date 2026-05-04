from fastapi import APIRouter, Depends
from typing import List, Dict
from app.security_rbac import require_roles

router = APIRouter(prefix="/data-residency", tags=["DataResidency"])


@router.get("/policy")
async def residency_policy(role: str = Depends(require_roles(['admin','ops']))):
    # Lightweight, static policy surface for MVP of data residency controls
    return {
        "policy_version": "v1.0",
        "data_centers": ["us-east-1", "us-west-2", "eu-central-1"],
        "multi_tenancy": True,
        "default_region": "us-east-1",
        "notes": "This surface is a placeholder MVP; extend with real residency configuration per environment."
    }
