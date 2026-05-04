from typing import List, Dict, Any
from fastapi import Depends
from app.security_rbac import require_roles
from app.audit import log_action
import logging
import json
from datetime import datetime

from fastapi import APIRouter

router = APIRouter()


@router.post("/frontend/logs")
async def ingest_frontend_logs(logs: List[Dict[str, Any]], role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist']))):
    log_action(action="ingest_frontend_logs", user=None, user_id=None, user_role=role, resource="frontend-logs", details={"count": len(logs)})
    """Ingest frontend logs from the web UI.

    Accepts a list of log records (dictionary per record) and persists them
    to a backend log sink (a dedicated log file) for later federation.
    """
    logger = logging.getLogger("frontend-logs")

    # Ensure a dedicated file sink exists
    if not any(isinstance(h, logging.FileHandler) and h.baseFilename.endswith("frontend-logs.log")
               for h in logger.handlers):
        try:
            import os
            # Store frontend logs under the repo root for consistency
            log_dir = os.path.abspath(os.path.join(os.path.dirname(__file__),"../../../../logs"))
            os.makedirs(log_dir, exist_ok=True)
            log_path = os.path.join(log_dir, "frontend-logs.log")
            fh = logging.FileHandler(log_path, mode="a", encoding="utf-8")
            fh.setFormatter(logging.Formatter('%(message)s'))
            logger.addHandler(fh)
        except Exception:
            # If we cannot attach a file sink, fall back to stdout only
            pass

    for rec in logs:
        # Normalize and persist each log as a JSON line
        entry = {
            "received_at": datetime.utcnow().isoformat(),
            **{str(k): v for k, v in rec.items()}  # ensure serializable map
        }
        try:
            logger.info(json.dumps(entry))
        except Exception:
            # Best-effort logging; do not fail ingestion
            pass

    return {"count": len(logs)}


@router.get("/frontend/logs/health")
async def frontend_logs_health(role: str = Depends(require_roles(['admin','ops','ml_engineer','data_scientist']))):
    log_action(action="frontend_logs_health", user=None, user_id=None, user_role=role, resource="frontend-logs", details={})
    
    """Health endpoint for frontend logs sink"""
    import os
    # Sink path: drift/logs/frontend-logs.log
    sink_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../logs/frontend-logs.log"))
    exists = os.path.exists(sink_path)
    size = os.path.getsize(sink_path) if exists else 0
    status = "ok" if exists else "missing"
    return {
        "status": status,
        "path": sink_path,
        "size_bytes": size,
    }
