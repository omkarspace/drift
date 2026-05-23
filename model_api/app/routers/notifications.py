"""
Notifications API for real-time alerts.
"""

import logging
import uuid
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/notifications", tags=["Notifications"])

# In-memory store
_notifications_db = []
_notification_preferences = {}


class Notification(BaseModel):
    id: str
    type: str
    title: str
    message: str
    severity: str
    model_id: Optional[str]
    created_at: str
    read: bool = False
    action_url: Optional[str] = None


class NotificationCreate(BaseModel):
    type: str
    title: str
    message: str
    severity: str = "info"
    model_id: Optional[str] = None
    action_url: Optional[str] = None


class NotificationPreferences(BaseModel):
    email_enabled: bool = True
    slack_enabled: bool = True
    in_app_enabled: bool = True
    digest_frequency: str = "realtime"


@router.post("", response_model=Notification)
async def create_notification(
    notification: NotificationCreate,
    workspace_id: str = Query("default")
):
    """Create a new notification."""
    notif = Notification(
        id=f"notif_{uuid.uuid4().hex[:10]}",
        type=notification.type,
        title=notification.title,
        message=notification.message,
        severity=notification.severity,
        model_id=notification.model_id,
        created_at=datetime.now().isoformat(),
        read=False,
        action_url=notification.action_url
    )
    
    _notifications_db.append({
        **notif.dict(),
        "workspace_id": workspace_id
    })
    
    return notif


@router.get("", response_model=List[Notification])
async def list_notifications(
    workspace_id: str = Query("default"),
    unread_only: bool = Query(False),
    limit: int = Query(50, le=100),
    offset: int = Query(0)
):
    """List notifications for workspace."""
    workspace_notifs = [
        n for n in _notifications_db 
        if n.get("workspace_id") == workspace_id
    ]
    
    if unread_only:
        workspace_notifs = [n for n in workspace_notifs if not n.get("read")]
    
    workspace_notifs.sort(key=lambda x: x["created_at"], reverse=True)
    
    return [
        Notification(
            id=n["id"],
            type=n["type"],
            title=n["title"],
            message=n["message"],
            severity=n["severity"],
            model_id=n.get("model_id"),
            created_at=n["created_at"],
            read=n.get("read", False),
            action_url=n.get("action_url")
        )
        for n in workspace_notifs[offset:offset + limit]
    ]


@router.get("/unread-count")
async def get_unread_count(
    workspace_id: str = Query("default")
):
    """Get count of unread notifications."""
    count = sum(
        1 for n in _notifications_db 
        if n.get("workspace_id") == workspace_id and not n.get("read", False)
    )
    return {"count": count}


@router.post("/{notification_id}/read")
async def mark_as_read(
    notification_id: str,
    workspace_id: str = Query("default")
):
    """Mark notification as read."""
    for n in _notifications_db:
        if n["id"] == notification_id and n.get("workspace_id") == workspace_id:
            n["read"] = True
            return {"message": "Marked as read"}
    
    raise HTTPException(status_code=404, detail="Notification not found")


@router.post("/read-all")
async def mark_all_as_read(
    workspace_id: str = Query("default")
):
    """Mark all notifications as read."""
    count = 0
    for n in _notifications_db:
        if n.get("workspace_id") == workspace_id:
            n["read"] = True
            count += 1
    
    return {"message": f"Marked {count} as read"}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: str,
    workspace_id: str = Query("default")
):
    """Delete a notification."""
    for i, n in enumerate(_notifications_db):
        if n["id"] == notification_id and n.get("workspace_id") == workspace_id:
            _notifications_db.pop(i)
            return {"message": "Deleted"}
    
    raise HTTPException(status_code=404, detail="Notification not found")


@router.get("/preferences", response_model=NotificationPreferences)
async def get_preferences(
    workspace_id: str = Query("default")
):
    """Get notification preferences."""
    return _notification_preferences.get(workspace_id, NotificationPreferences())


@router.put("/preferences", response_model=NotificationPreferences)
async def update_preferences(
    prefs: NotificationPreferences,
    workspace_id: str = Query("default")
):
    """Update notification preferences."""
    _notification_preferences[workspace_id] = prefs
    return prefs


# Notification types
NOTIFICATION_TYPES = {
    "drift_detected": {"severity": "warning", "icon": "📊"},
    "model_degraded": {"severity": "critical", "icon": "⚠️"},
    "alert_triggered": {"severity": "info", "icon": "🔔"},
    "retraining_complete": {"severity": "success", "icon": "✅"},
    "new_model": {"severity": "info", "icon": "🧠"},
}