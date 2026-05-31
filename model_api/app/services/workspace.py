"""
Workspace management for multi-tenant RBAC.
"""

import json
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any

from app.db.database import DatabaseManager
from app.db.models import Workspace, WorkspaceMember, WorkspaceInvite


class WorkspaceService:
    """Workspace business logic with PostgreSQL persistence."""

    def create_workspace(self, name: str, owner_id: str) -> Workspace:
        """Create a new workspace."""
        slug = name.lower().replace(" ", "-")
        workspace_id = f"ws_{uuid.uuid4().hex[:12]}"
        workspace = Workspace(
            id=workspace_id,
            name=name,
            slug=slug,
            owner_id=owner_id,
            plan="free",
            settings="{}",
        )
        with DatabaseManager.get_session() as session:
            session.add(workspace)
            session.flush()
            member = WorkspaceMember(
                id=f"wm_{uuid.uuid4().hex[:8]}",
                workspace_id=workspace.id,
                user_id=owner_id,
                role="admin",
            )
            session.add(member)
            return workspace

    def get_workspace(self, workspace_id: str) -> Optional[Workspace]:
        """Get workspace by ID."""
        with DatabaseManager.get_session() as session:
            return session.query(Workspace).filter(Workspace.id == workspace_id).first()

    def list_workspaces(self, user_id: str) -> List[Workspace]:
        """List workspaces for a user."""
        with DatabaseManager.get_session() as session:
            return (
                session.query(Workspace)
                .join(WorkspaceMember, Workspace.id == WorkspaceMember.workspace_id)
                .filter(WorkspaceMember.user_id == user_id)
                .all()
            )

    def add_member(
        self,
        workspace_id: str,
        user_id: str,
        role: str = "viewer",
    ) -> Optional[WorkspaceMember]:
        """Add member to workspace."""
        with DatabaseManager.get_session() as session:
            existing = (
                session.query(WorkspaceMember)
                .filter(
                    WorkspaceMember.workspace_id == workspace_id,
                    WorkspaceMember.user_id == user_id,
                )
                .first()
            )
            if existing:
                return None
            member = WorkspaceMember(
                id=f"wm_{uuid.uuid4().hex[:8]}",
                workspace_id=workspace_id,
                user_id=user_id,
                role=role,
            )
            session.add(member)
            return member

    def remove_member(self, workspace_id: str, user_id: str) -> bool:
        """Remove member from workspace."""
        with DatabaseManager.get_session() as session:
            member = (
                session.query(WorkspaceMember)
                .filter(
                    WorkspaceMember.workspace_id == workspace_id,
                    WorkspaceMember.user_id == user_id,
                )
                .first()
            )
            if member:
                session.delete(member)
                return True
            return False

    def update_member_role(
        self,
        workspace_id: str,
        user_id: str,
        new_role: str,
    ) -> Optional[WorkspaceMember]:
        """Update member role."""
        with DatabaseManager.get_session() as session:
            member = (
                session.query(WorkspaceMember)
                .filter(
                    WorkspaceMember.workspace_id == workspace_id,
                    WorkspaceMember.user_id == user_id,
                )
                .first()
            )
            if member:
                member.role = new_role
                return member
            return None

    def list_members(self, workspace_id: str) -> List[WorkspaceMember]:
        """List members of a workspace."""
        with DatabaseManager.get_session() as session:
            return (
                session.query(WorkspaceMember)
                .filter(WorkspaceMember.workspace_id == workspace_id)
                .all()
            )

    def invite_member(
        self,
        workspace_id: str,
        email: str,
        role: str,
        created_by: str,
    ) -> WorkspaceInvite:
        """Invite user to workspace."""
        invite = WorkspaceInvite(
            id=f"inv_{uuid.uuid4().hex[:8]}",
            workspace_id=workspace_id,
            email=email,
            role=role,
            token=uuid.uuid4().hex,
            expires_at=datetime.now(timezone.utc) + timedelta(days=7),
            created_by=created_by,
        )
        with DatabaseManager.get_session() as session:
            session.add(invite)
            return invite

    def accept_invite(self, token: str, user_id: str) -> Optional[WorkspaceMember]:
        """Accept workspace invitation."""
        with DatabaseManager.get_session() as session:
            invite = (
                session.query(WorkspaceInvite)
                .filter(
                    WorkspaceInvite.token == token,
                    WorkspaceInvite.expires_at > datetime.now(timezone.utc),
                )
                .first()
            )
            if not invite:
                return None
            member = WorkspaceMember(
                id=f"wm_{uuid.uuid4().hex[:8]}",
                workspace_id=invite.workspace_id,
                user_id=user_id,
                role=invite.role,
            )
            session.add(member)
            session.delete(invite)
            return member

    def check_permission(
        self,
        workspace_id: str,
        user_id: str,
        required_role: str,
    ) -> bool:
        """Check if user has required permission."""
        role_levels = {"viewer": 0, "editor": 1, "admin": 2}
        with DatabaseManager.get_session() as session:
            member = (
                session.query(WorkspaceMember)
                .filter(
                    WorkspaceMember.workspace_id == workspace_id,
                    WorkspaceMember.user_id == user_id,
                )
                .first()
            )
            if not member:
                return False
            user_level = role_levels.get(member.role, 0)
            required_level = role_levels.get(required_role, 2)
            return user_level >= required_level

    def get_workspace_settings(self, workspace_id: str) -> Dict[str, Any]:
        """Get workspace settings."""
        with DatabaseManager.get_session() as session:
            workspace = (
                session.query(Workspace).filter(Workspace.id == workspace_id).first()
            )
            if not workspace:
                return {}
            return json.loads(workspace.settings or "{}")

    def update_workspace_settings(
        self,
        workspace_id: str,
        settings: Dict[str, Any],
    ) -> Optional[Workspace]:
        """Update workspace settings."""
        with DatabaseManager.get_session() as session:
            workspace = (
                session.query(Workspace).filter(Workspace.id == workspace_id).first()
            )
            if not workspace:
                return None
            workspace.settings = json.dumps(settings)
            return workspace


# Role permissions
ROLE_PERMISSIONS = {
    "admin": [
        "workspace.manage",
        "models.crud",
        "alerts.crud",
        "reflections.write",
        "api_keys.crud",
        "webhooks.crud",
        "members.manage",
        "settings.manage",
    ],
    "editor": [
        "models.read",
        "models.update",
        "alerts.crud",
        "reflections.write",
        "reflections.read",
    ],
    "viewer": [
        "models.read",
        "reflections.read",
        "alerts.read",
    ],
}
