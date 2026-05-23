"""
API Key Management endpoints.
"""

import os
import secrets
import hashlib
import logging
from datetime import datetime, timedelta
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/api-keys", tags=["API Keys"])

# In-memory store (use database in production)
_api_keys_store = []


class APIKeyCreate(BaseModel):
    name: str = Field(..., description="Name for this API key")
    scopes: List[str] = Field(default=["read:all"], description="Permissions")
    expires_days: Optional[int] = Field(None, description="Days until expiry")


class APIKeyResponse(BaseModel):
    id: str
    name: str
    key_prefix: str
    scopes: List[str]
    created_at: str
    expires_at: Optional[str]
    last_used: Optional[str]
    is_active: bool


class APIKeyCreateResponse(BaseModel):
    api_key: str = Field(..., description="The actual API key (only shown once!)")
    id: str
    name: str
    scopes: List[str]
    expires_at: Optional[str]


def _hash_key(key: str) -> str:
    """Hash API key for storage (never store raw keys)."""
    return hashlib.sha256(key.encode()).hexdigest()


def _generate_key() -> str:
    """Generate a new API key."""
    return f"dk_{secrets.token_urlsafe(32)}"


@router.post("", response_model=APIKeyCreateResponse)
async def create_api_key(
    key_data: APIKeyCreate,
    auth: dict = Depends(lambda: {"user": "authenticated"})
):
    """Create a new API key."""
    api_key = _generate_key()
    key_hash = _hash_key(api_key)
    
    expires_at = None
    if key_data.expires_days:
        expires_at = (datetime.now() + timedelta(days=key_data.expires_days)).isoformat()
    
    key_entry = {
        "id": f"key_{secrets.token_hex(8)}",
        "name": key_data.name,
        "key_hash": key_hash,
        "key_prefix": api_key[:12] + "...",
        "scopes": key_data.scopes,
        "created_at": datetime.now().isoformat(),
        "expires_at": expires_at,
        "last_used": None,
        "is_active": True,
        "user_id": auth.get("user_id", "default")
    }
    
    _api_keys_store.append(key_entry)
    
    return APIKeyCreateResponse(
        api_key=api_key,
        id=key_entry["id"],
        name=key_entry["name"],
        scopes=key_entry["scopes"],
        expires_at=key_entry["expires_at"]
    )


@router.get("", response_model=List[APIKeyResponse])
async def list_api_keys(
    auth: dict = Depends(lambda: {"user": "authenticated"})
):
    """List all API keys (without showing the actual keys)."""
    user_id = auth.get("user_id", "default")
    user_keys = [k for k in _api_keys_store if k.get("user_id") == user_id]
    
    return [
        APIKeyResponse(
            id=k["id"],
            name=k["name"],
            key_prefix=k["key_prefix"],
            scopes=k["scopes"],
            created_at=k["created_at"],
            expires_at=k.get("expires_at"),
            last_used=k.get("last_used"),
            is_active=k["is_active"]
        )
        for k in user_keys
    ]


@router.delete("/{key_id}")
async def delete_api_key(
    key_id: str,
    auth: dict = Depends(lambda: {"user": "authenticated"})
):
    """Revoke an API key."""
    user_id = auth.get("user_id", "default")
    
    for key in _api_keys_store:
        if key["id"] == key_id and key.get("user_id") == user_id:
            key["is_active"] = False
            return {"message": "API key revoked"}
    
    raise HTTPException(status_code=404, detail="API key not found")


@router.post("/{key_id}/rotate")
async def rotate_api_key(
    key_id: str,
    auth: dict = Depends(lambda: {"user": "authenticated"})
):
    """Rotate an API key (invalidate old, create new)."""
    user_id = auth.get("user_id", "default")
    
    for i, key in enumerate(_api_keys_store):
        if key["id"] == key_id and key.get("user_id") == user_id:
            # Create new key
            new_key = _generate_key()
            key["is_active"] = False
            key["rotated_at"] = datetime.now().isoformat()
            
            new_entry = {
                "id": f"key_{secrets.token_hex(8)}",
                "name": f"{key['name']} (rotated)",
                "key_hash": _hash_key(new_key),
                "key_prefix": new_key[:12] + "...",
                "scopes": key["scopes"],
                "created_at": datetime.now().isoformat(),
                "expires_at": key.get("expires_at"),
                "last_used": None,
                "is_active": True,
                "user_id": user_id,
                "rotated_from": key_id
            }
            _api_keys_store.append(new_entry)
            
            return {
                "new_api_key": new_key,
                "message": "Key rotated successfully"
            }
    
    raise HTTPException(status_code=404, detail="API key not found")


# Scopes available
AVAILABLE_SCOPES = {
    "read:models": "View models and metrics",
    "write:models": "Create/update models",
    "read:reflections": "View reflection data",
    "write:reflections": "Log predictions",
    "read:alerts": "View alerts",
    "write:alerts": "Manage alerts",
    "read:workspaces": "View workspaces",
    "write:workspaces": "Manage workspaces",
    "admin:*": "Full admin access"
}

@router.get("/scopes")
async def get_available_scopes():
    """Get list of available scopes."""
    return {"scopes": AVAILABLE_SCOPES}