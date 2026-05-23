"""
Audit Log API for tracking all actions (SOC2 compliance).
"""

import logging
import uuid
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/audit", tags=["Audit"])

# In-memory store
_audit_log = []


class AuditEvent(BaseModel):
    id: str
    action: str
    resource_type: str
    resource_id: Optional[str]
    user_id: str
    workspace_id: str
    details: dict
    ip_address: Optional[str]
    user_agent: Optional[str]
    timestamp: str


class AuditQuery(BaseModel):
    user_id: Optional[str] = None
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    action: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None


def log_audit(
    action: str,
    resource_type: str,
    resource_id: Optional[str],
    user_id: str,
    workspace_id: str,
    details: dict,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
):
    """Log an audit event."""
    event = AuditEvent(
        id=f"audit_{uuid.uuid4().hex[:12]}",
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        user_id=user_id,
        workspace_id=workspace_id,
        details=details,
        ip_address=ip_address,
        user_agent=user_agent,
        timestamp=datetime.now().isoformat()
    )
    _audit_log.append(event.dict())
    return event


@router.get("", response_model=List[AuditEvent])
async def query_audit_log(
    workspace_id: str = Query("default"),
    user_id: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    resource_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0)
):
    """Query audit log with filters."""
    events = [e for e in _audit_log if e.get("workspace_id") == workspace_id]
    
    if user_id:
        events = [e for e in events if e.get("user_id") == user_id]
    if resource_type:
        events = [e for e in events if e.get("resource_type") == resource_type]
    if resource_id:
        events = [e for e in events if e.get("resource_id") == resource_id]
    if action:
        events = [e for e in events if e.get("action") == action]
    
    events.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return events[offset:offset + limit]


@router.get("/export")
async def export_audit_log(
    workspace_id: str = Query("default"),
    start_date: str = Query(...),
    end_date: str = Query(...),
    format: str = Query("json")
):
    """Export audit log for compliance reporting."""
    events = [
        e for e in _audit_log 
        if e.get("workspace_id") == workspace_id
        and start_date <= e.get("timestamp", "") <= end_date
    ]
    
    if format == "csv":
        import csv
        import io
        
        output = io.StringIO()
        if events:
            writer = csv.DictWriter(output, fieldnames=events[0].keys())
            writer.writeheader()
            writer.writerows(events)
        
        return {
            "format": "csv",
            "content": output.getvalue(),
            "count": len(events)
        }
    
    return {
        "format": "json",
        "events": events,
        "count": len(events),
        "start_date": start_date,
        "end_date": end_date
    }


@router.get("/stats")
async def get_audit_stats(
    workspace_id: str = Query("default"),
    days: int = Query(30)
):
    """Get audit statistics."""
    from datetime import timedelta
    
    cutoff = (datetime.now() - timedelta(days=days)).isoformat()
    
    events = [
        e for e in _audit_log 
        if e.get("workspace_id") == workspace_id
        and e.get("timestamp", "") >= cutoff
    ]
    
    # Count by action
    action_counts = {}
    for e in events:
        action = e.get("action", "unknown")
        action_counts[action] = action_counts.get(action, 0) + 1
    
    # Count by user
    user_counts = {}
    for e in events:
        user = e.get("user_id", "unknown")
        user_counts[user] = user_counts.get(user, 0) + 1
    
    # Count by resource type
    resource_counts = {}
    for e in events:
        resource = e.get("resource_type", "unknown")
        resource_counts[resource] = resource_counts.get(resource, 0) + 1
    
    return {
        "total_events": len(events),
        "by_action": action_counts,
        "by_user": user_counts,
        "by_resource_type": resource_counts,
        "period_days": days
    }


# Action types for audit log
AUDIT_ACTIONS = {
    # Model actions
    "model.created": "Model created",
    "model.updated": "Model updated",
    "model.deleted": "Model deleted",
    "model.registered": "Model registered",
    
    # Reflection actions
    "reflection.logged": "Prediction logged",
    "reflection.batch_imported": "Batch imported",
    
    # Alert actions
    "alert.created": "Alert created",
    "alert.resolved": "Alert resolved",
    "alert.rule.created": "Alert rule created",
    "alert.rule.updated": "Alert rule updated",
    "alert.rule.deleted": "Alert rule deleted",
    
    # Integration actions
    "api_key.created": "API key created",
    "api_key.rotated": "API key rotated",
    "api_key.revoked": "API key revoked",
    "webhook.created": "Webhook created",
    "webhook.updated": "Webhook updated",
    "webhook.deleted": "Webhook triggered",
    
    # Workspace actions
    "workspace.created": "Workspace created",
    "workspace.member_added": "Member added",
    "workspace.member_removed": "Member removed",
    "workspace.settings.updated": "Settings updated",
    
    # User actions
    "user.login": "User logged in",
    "user.logout": "User logged out",
    "user.password_changed": "Password changed",
}