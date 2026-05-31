"""
FastAPI dependencies: JWT auth, API key auth, and RBAC role checking.
"""

import re
from typing import List, Optional, Dict, Any

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

from app.security.auth import verify_token
from app.security.users import get_user_by_username, User
from app.security.api_keys import api_key_manager
from app.database import current_tenant_id

security = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> User:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token_data = verify_token(credentials.credentials)

    user = get_user_by_username(token_data.sub)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    if user.tenant_id:
        current_tenant_id.set(user.tenant_id)

    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.disabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user"
        )
    return current_user


def require_scope(required_scope: str):
    async def scope_checker(user: User = Depends(get_current_active_user)):
        if required_scope not in user.scopes and "admin" not in user.scopes:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required scope: {required_scope}",
            )
        return user

    return scope_checker


async def verify_api_key_or_token(
    api_key: Optional[str] = Depends(api_key_header),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Dict[str, Any]:
    if api_key:
        key_data = api_key_manager.verify_key(api_key)
        if key_data:
            if key_data.tenant_id:
                current_tenant_id.set(key_data.tenant_id)
            return {
                "type": "api_key",
                "id": key_data.id,
                "name": key_data.name,
                "scopes": key_data.scopes,
                "rate_limit": key_data.rate_limit,
                "tenant_id": key_data.tenant_id,
            }

    if credentials:
        try:
            token_data = verify_token(credentials.credentials)
            user = get_user_by_username(token_data.sub)
            if user and user.tenant_id:
                current_tenant_id.set(user.tenant_id)

            return {
                "type": "jwt",
                "id": token_data.sub,
                "scopes": token_data.scopes,
                "tenant_id": user.tenant_id if user else None,
            }
        except HTTPException:
            pass

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication",
        headers={"WWW-Authenticate": "Bearer, APIKey"},
    )


# RBAC from security_rbac.py
ALLOWED_ROLES = {"admin", "data_scientist", "ml_engineer", "ops", "viewer"}


class UserRole(BaseModel):
    role: str
    roles: List[str]

    def has_permission(self, required_roles: List[str]) -> bool:
        return any(r in required_roles for r in self.roles)


def _sanitize_role(role: str) -> str:
    if not role:
        return ""
    sanitized = re.sub(r"[^a-z_]", "", role.lower().strip())
    if sanitized not in ALLOWED_ROLES:
        return ""
    return sanitized


def _get_user_role(
    x_user_role: Optional[str] = Header(None, alias="X-User-Role")
) -> UserRole:
    if not x_user_role:
        raise HTTPException(status_code=401, detail="Missing X-User-Role header")

    if "," in x_user_role:
        roles = [_sanitize_role(r) for r in x_user_role.split(",")]
        roles = [r for r in roles if r]
        if not roles:
            raise HTTPException(
                status_code=403, detail="Invalid role: no valid roles found"
            )
        return UserRole(role=roles[0], roles=roles)

    role = _sanitize_role(x_user_role)
    if not role:
        raise HTTPException(
            status_code=403,
            detail=f"Invalid role. Must be one of: {', '.join(ALLOWED_ROLES)}",
        )

    return UserRole(role=role, roles=[role])


def require_roles(required: List[str]):
    async def _inner(user: UserRole = Depends(_get_user_role)) -> UserRole:
        if user.has_permission(required):
            return user
        raise HTTPException(
            status_code=403,
            detail=f"Forbidden: requires one of {required}, but user has {user.roles}",
        )

    return _inner


def require_all_roles(required: List[str]):
    async def _inner(user: UserRole = Depends(_get_user_role)) -> UserRole:
        if all(r in user.roles for r in required):
            return user
        raise HTTPException(
            status_code=403,
            detail=f"Forbidden: requires all of {required}, but user has {user.roles}",
        )

    return _inner


def get_user_role() -> UserRole:
    return Depends(_get_user_role)
