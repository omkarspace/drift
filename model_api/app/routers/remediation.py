from fastapi import APIRouter, Depends
from pydantic import BaseModel
import uuid
from datetime import datetime
import logging

from app.audit import log_action
from app.security import require_roles

router = APIRouter(prefix="/remediate", tags=["Remediation"])
logger = logging.getLogger(__name__)


class RetrainRequest(BaseModel):
    model_id: str
    trigger: str  # e.g., 'drift_threshold', 'manual'
    reason: str | None = None


@router.post("/retrain")
async def retrain_model(
    req: RetrainRequest,
    role: str = Depends(require_roles(["admin", "ops", "ml_engineer"])),
):
    # In a real system, you'd enqueue a retraining job; here we simulate with a pipeline_id
    pipeline_id = f"retrain-{uuid.uuid4()}"
    log_action(
        action="trigger_retrain",
        user=None,
        user_role=role,
        resource=req.model_id,
        details={
            "model_id": req.model_id,
            "trigger": req.trigger,
            "pipeline_id": pipeline_id,
            "reason": req.reason,
        },
    )
    return {
        "status": "triggered",
        "model_id": req.model_id,
        "pipeline_id": pipeline_id,
        "trigger": req.trigger,
        "requested_at": datetime.utcnow().isoformat(),
    }
