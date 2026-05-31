import json
import os
import logging
from typing import List, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)

AUDIT_LOG_PATH = "/app/logs/audit.log"


def _ensure_log_file():
    dirpath = os.path.dirname(AUDIT_LOG_PATH)
    if not os.path.exists(dirpath):
        try:
            os.makedirs(dirpath, exist_ok=True)
        except OSError as e:
            logger.warning("Cannot create audit log directory %s: %s", dirpath, e)
    # Ensure the file exists
    try:
        with open(AUDIT_LOG_PATH, "a", encoding="utf-8"):
            pass
    except OSError:
        logger.warning("Cannot write to audit log file %s", AUDIT_LOG_PATH)


def log_action(
    action: str,
    user: str | None = None,
    user_id: str | None = None,
    user_role: str | None = None,
    resource: str | None = None,
    details: dict | None = None,
):
    """Append an audit event to the audit log in JSON lines (structured)."""
    _ensure_log_file()
    entry = {
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "action": action,
        "user": user,
        "user_id": user_id,
        "role": user_role,
        "resource": resource,
        "details": details or {},
    }
    try:
        with open(AUDIT_LOG_PATH, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry) + "\n")
    except OSError as e:
        logger.warning("Failed to write audit log entry: %s", e)


def read_audit_logs(limit: int = 100) -> List[Dict[str, Any]]:
    """Read latest audit logs as JSON objects where possible."""
    _ensure_log_file()
    logs: List[Dict[str, Any]] = []
    try:
        with open(AUDIT_LOG_PATH, "r", encoding="utf-8") as f:
            lines = f.readlines()
        for line in lines[-limit:]:
            line = line.strip()
            if not line:
                continue
            try:
                logs.append(json.loads(line))
            except json.JSONDecodeError:
                logs.append({"raw": line})
    except OSError as e:
        logger.warning("Failed to read audit log: %s", e)
    return logs
