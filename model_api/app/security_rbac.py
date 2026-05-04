from typing import List, Optional
import re

from fastapi import Depends, Header, HTTPException
from pydantic import BaseModel


ALLOWED_ROLES = {"admin", "data_scientist", "ml_engineer", "ops", "viewer"}


class UserRole(BaseModel):
    role: str
    roles: List[str]

    def has_permission(self, required_roles: List[str]) -> bool:
        return any(r in required_roles for r in self.roles)


def _sanitize_role(role: str) -> str:
    """Sanitize and validate a role string."""
    if not role:
        return ""
    sanitized = re.sub(r'[^a-z_]', '', role.lower().strip())
    if sanitized not in ALLOWED_ROLES:
        return ""
    return sanitized


def _get_user_role(x_user_role: Optional[str] = Header(None, alias="X-User-Role")) -> UserRole:
    if not x_user_role:
        raise HTTPException(status_code=401, detail="Missing X-User-Role header")
    
    if "," in x_user_role:
        roles = [_sanitize_role(r) for r in x_user_role.split(",")]
        roles = [r for r in roles if r]
        if not roles:
            raise HTTPException(status_code=403, detail="Invalid role: no valid roles found")
        return UserRole(role=roles[0], roles=roles)
    
    role = _sanitize_role(x_user_role)
    if not role:
        raise HTTPException(status_code=403, detail=f"Invalid role. Must be one of: {', '.join(ALLOWED_ROLES)}")
    
    return UserRole(role=role, roles=[role])


def require_roles(required: List[str]):
    """Dependency that requires specific roles (any of the provided roles grants access)."""
    async def _inner(user: UserRole = Depends(_get_user_role)) -> UserRole:
        if user.has_permission(required):
            return user
        raise HTTPException(
            status_code=403,
            detail=f"Forbidden: requires one of {required}, but user has {user.roles}"
        )
    return _inner


def require_all_roles(required: List[str]):
    """Dependency that requires ALL specified roles."""
    async def _inner(user: UserRole = Depends(_get_user_role)) -> UserRole:
        if all(r in user.roles for r in required):
            return user
        raise HTTPException(
            status_code=403,
            detail=f"Forbidden: requires all of {required}, but user has {user.roles}"
        )
    return _inner


def get_user_role() -> UserRole:
    """Get current user role without enforcement (for optional auth)."""
    return Depends(_get_user_role)