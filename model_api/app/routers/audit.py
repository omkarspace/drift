from fastapi import APIRouter, Depends
from typing import List

from model_api.app.audit import log_action, read_audit_logs
from model_api.app.security_rbac import require_roles

router = APIRouter(prefix="/audit", tags=["Audit"])


@router.get("/logs")
async def get_logs(limit: int = 100, role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist']))) -> List[dict]:
    log_action(action="audit_logs_fetch", user=None, user_role=role, details={"limit": limit})
    logs = read_audit_logs(limit)
    return logs
