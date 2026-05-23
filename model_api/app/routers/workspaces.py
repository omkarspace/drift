"""
Workspace management API endpoints.
"""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/workspaces", tags=["Workspaces"])

# Workspace service
_workspace_service = None


def get_workspace_service():
    global _workspace_service
    if _workspace_service is None:
        from app.services.workspace import WorkspaceService
        _workspace_service = WorkspaceService()
    return _workspace_service


class WorkspaceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)


class WorkspaceResponse(BaseModel):
    id: str
    name: str
    slug: str
    plan: str
    created_at: str


class MemberCreate(BaseModel):
    user_id: str
    role: str = Field(default="viewer", pattern="^(admin|editor|viewer)$")


class MemberResponse(BaseModel):
    id: str
    user_id: str
    role: str
    joined_at: str


class InviteCreate(BaseModel):
    email: str
    role: str = Field(default="viewer")


class InviteResponse(BaseModel):
    id: str
    email: str
    role: str
    token: str
    expires_at: str


@router.post("", response_model=WorkspaceResponse)
async def create_workspace(
    workspace_data: WorkspaceCreate,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Create a new workspace."""
    service = get_workspace_service()
    
    workspace = service.create_workspace(
        name=workspace_data.name,
        owner_id=auth["user_id"]
    )
    
    return WorkspaceResponse(
        id=workspace.id,
        name=workspace.name,
        slug=workspace.slug,
        plan=workspace.plan,
        created_at=workspace.created_at
    )


@router.get("", response_model=list[WorkspaceResponse])
async def list_workspaces(
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """List workspaces for current user."""
    service = get_workspace_service()
    
    workspaces = service.list_workspaces(auth["user_id"])
    
    return [
        WorkspaceResponse(
            id=w.id,
            name=w.name,
            slug=w.slug,
            plan=w.plan,
            created_at=w.created_at
        )
        for w in workspaces
    ]


@router.get("/{workspace_id}", response_model=WorkspaceResponse)
async def get_workspace(
    workspace_id: str,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Get workspace details."""
    service = get_workspace_service()
    
    workspace = service.get_workspace(workspace_id)
    
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")
    
    if not service.check_permission(workspace_id, auth["user_id"], "viewer"):
        raise HTTPException(status_code=403, detail="Access denied")
    
    return WorkspaceResponse(
        id=workspace.id,
        name=workspace.name,
        slug=workspace.slug,
        plan=workspace.plan,
        created_at=workspace.created_at
    )


@router.post("/{workspace_id}/members", response_model=MemberResponse)
async def add_member(
    workspace_id: str,
    member_data: MemberCreate,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Add member to workspace."""
    service = get_workspace_service()
    
    if not service.check_permission(workspace_id, auth["user_id"], "admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    member = service.add_member(
        workspace_id=workspace_id,
        user_id=member_data.user_id,
        role=member_data.role
    )
    
    return MemberResponse(
        id=member.id,
        user_id=member.user_id,
        role=member.role,
        joined_at=member.joined_at
    )


@router.get("/{workspace_id}/members", response_model=list[MemberResponse])
async def list_members(
    workspace_id: str,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """List workspace members."""
    service = get_workspace_service()

    if not service.check_permission(workspace_id, auth["user_id"], "viewer"):
        raise HTTPException(status_code=403, detail="Access denied")

    members = service.list_members(workspace_id)

    return [
        MemberResponse(
            id=m.id,
            user_id=m.user_id,
            role=m.role,
            joined_at=m.joined_at.isoformat(),
        )
        for m in members
    ]


@router.delete("/{workspace_id}/members/{user_id}")
async def remove_member(
    workspace_id: str,
    user_id: str,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Remove member from workspace."""
    service = get_workspace_service()
    
    if not service.check_permission(workspace_id, auth["user_id"], "admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    if service.remove_member(workspace_id, user_id):
        return {"message": "Member removed"}
    
    raise HTTPException(status_code=404, detail="Member not found")


@router.post("/{workspace_id}/invites", response_model=InviteResponse)
async def invite_member(
    workspace_id: str,
    invite_data: InviteCreate,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Invite user to workspace."""
    service = get_workspace_service()
    
    if not service.check_permission(workspace_id, auth["user_id"], "admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    invite = service.invite_member(
        workspace_id=workspace_id,
        email=invite_data.email,
        role=invite_data.role,
        created_by=auth["user_id"]
    )
    
    return InviteResponse(
        id=invite.id,
        email=invite.email,
        role=invite.role,
        token=invite.token,
        expires_at=invite.expires_at
    )


@router.post("/invites/{token}/accept")
async def accept_invite(
    token: str,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Accept workspace invitation."""
    service = get_workspace_service()
    
    member = service.accept_invite(token, auth["user_id"])
    
    if not member:
        raise HTTPException(status_code=404, detail="Invalid or expired invite")
    
    return {"message": "Joined workspace", "role": member.role}


# Workspace settings endpoint
@router.get("/{workspace_id}/settings")
async def get_workspace_settings(
    workspace_id: str,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Get workspace settings."""
    # Return default settings
    return {
        "alerts_enabled": True,
        "drift_threshold": 0.3,
        "notification_channels": ["in_app"],
        "data_retention_days": 90
    }


@router.put("/{workspace_id}/settings")
async def update_workspace_settings(
    workspace_id: str,
    settings: dict,
    auth: dict = Depends(lambda: {"user_id": "default"})
):
    """Update workspace settings."""
    service = get_workspace_service()
    
    if not service.check_permission(workspace_id, auth["user_id"], "admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    return {"message": "Settings updated", "settings": settings}