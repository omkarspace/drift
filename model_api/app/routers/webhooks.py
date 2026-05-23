"""
Webhook Configuration for Alerts.

Allows users to configure webhooks that get triggered when drift is detected.
"""

import logging
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/webhooks", tags=["Webhooks"])

# In-memory store (use database in production)
_webhook_store = []


class WebhookCreate(BaseModel):
    name: str = Field(..., description="Webhook name")
    url: str = Field(..., description="Webhook URL")
    events: List[str] = Field(..., description="Events to trigger on")
    secret: Optional[str] = Field(None, description="HMAC secret for signing")
    enabled: bool = Field(default=True)
    workspace_id: Optional[str] = Field(None, description="Workspace ID")


class WebhookResponse(BaseModel):
    id: str
    name: str
    url: str
    events: List[str]
    enabled: bool
    created_at: str
    last_triggered: Optional[str]
    failure_count: int


class WebhookTestResponse(BaseModel):
    success: bool
    status_code: Optional[int]
    response_body: Optional[str]
    error: Optional[str]


def _verify_signature(payload: bytes, signature: str, secret: str) -> bool:
    """Verify HMAC signature of webhook payload."""
    import hmac
    import hashlib
    
    expected = hmac.new(
        secret.encode(),
        payload,
        hashlib.sha256
    ).hexdigest()
    
    return hmac.compare_digest(signature, expected)


@router.post("", response_model=WebhookResponse)
async def create_webhook(
    webhook: WebhookCreate,
    auth: dict = Depends(lambda: {"user": "authenticated", "workspace_id": "default"})
):
    """Create a new webhook configuration."""
    
    # Validate events
    valid_events = ["drift_detected", "model_degraded", "alert_triggered", "retraining_complete"]
    for event in webhook.events:
        if event not in valid_events:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid event: {event}. Valid: {valid_events}"
            )
    
    workspace_id = auth.get("workspace_id", "default")
    
    webhook_entry = {
        "id": f"wh_{uuid.uuid4().hex[:12]}",
        "name": webhook.name,
        "url": webhook.url,
        "events": webhook.events,
        "secret": webhook.secret or "",
        "enabled": webhook.enabled,
        "workspace_id": workspace_id,
        "created_at": datetime.now().isoformat(),
        "last_triggered": None,
        "failure_count": 0
    }
    
    _webhook_store.append(webhook_entry)
    
    return WebhookResponse(
        id=webhook_entry["id"],
        name=webhook_entry["name"],
        url=webhook_entry["url"],
        events=webhook_entry["events"],
        enabled=webhook_entry["enabled"],
        created_at=webhook_entry["created_at"],
        last_triggered=webhook_entry["last_triggered"],
        failure_count=0
    )


@router.get("", response_model=List[WebhookResponse])
async def list_webhooks(
    workspace_id: Optional[str] = None,
    auth: dict = Depends(lambda: {"user": "authenticated", "workspace_id": "default"})
):
    """List all webhooks for the workspace."""
    ws = workspace_id or auth.get("workspace_id", "default")
    
    webhooks = [
        WebhookResponse(
            id=w["id"],
            name=w["name"],
            url=w["url"],
            events=w["events"],
            enabled=w["enabled"],
            created_at=w["created_at"],
            last_triggered=w.get("last_triggered"),
            failure_count=w.get("failure_count", 0)
        )
        for w in _webhook_store 
        if w.get("workspace_id") == ws
    ]
    
    return webhooks


@router.delete("/{webhook_id}")
async def delete_webhook(
    webhook_id: str,
    auth: dict = Depends(lambda: {"user": "authenticated", "workspace_id": "default"})
):
    """Delete a webhook."""
    ws = auth.get("workspace_id", "default")
    
    for i, w in enumerate(_webhook_store):
        if w["id"] == webhook_id and w.get("workspace_id") == ws:
            _webhook_store.pop(i)
            return {"message": "Webhook deleted"}
    
    raise HTTPException(status_code=404, detail="Webhook not found")


@router.post("/{webhook_id}/test", response_model=WebhookTestResponse)
async def test_webhook(
    webhook_id: str,
    auth: dict = Depends(lambda: {"user": "authenticated", "workspace_id": "default"})
):
    """Send a test payload to the webhook."""
    ws = auth.get("workspace_id", "default")
    
    webhook = None
    for w in _webhook_store:
        if w["id"] == webhook_id and w.get("workspace_id") == ws:
            webhook = w
            break
    
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    
    # Build test payload
    test_payload = {
        "event": "test",
        "timestamp": datetime.now().isoformat(),
        "message": "This is a test webhook from Darpan"
    }
    
    try:
        import httpx
        import json
        
        headers = {"Content-Type": "application/json"}
        
        # Add signature if secret is configured
        if webhook.get("secret"):
            import hmac
            import hashlib
            body = json.dumps(test_payload)
            signature = hmac.new(
                webhook["secret"].encode(),
                body.encode(),
                hashlib.sha256
            ).hexdigest()
            headers["X-Darpan-Signature"] = f"sha256={signature}"
        
        response = httpx.post(
            webhook["url"],
            json=test_payload,
            headers=headers,
            timeout=10.0
        )
        
        return WebhookTestResponse(
            success=response.status_code < 400,
            status_code=response.status_code,
            response_body=response.text[:500] if response.text else None,
            error=None if response.status_code < 400 else f"HTTP {response.status_code}"
        )
        
    except Exception as e:
        return WebhookTestResponse(
            success=False,
            error=str(e)
        )


@router.post("/{webhook_id}/toggle")
async def toggle_webhook(
    webhook_id: str,
    enabled: bool,
    auth: dict = Depends(lambda: {"user": "authenticated", "workspace_id": "default"})
):
    """Enable or disable a webhook."""
    ws = auth.get("workspace_id", "default")
    
    for w in _webhook_store:
        if w["id"] == webhook_id and w.get("workspace_id") == ws:
            w["enabled"] = enabled
            return {"message": f"Webhook {'enabled' if enabled else 'disabled'}"}
    
    raise HTTPException(status_code=404, detail="Webhook not found")


# Valid webhook events
WEBHOOK_EVENTS = {
    "drift_detected": "Triggered when model drift exceeds threshold",
    "model_degraded": "Triggered when model performance drops",
    "alert_triggered": "Triggered when any alert is created",
    "retraining_complete": "Triggered when model retraining finishes"
}