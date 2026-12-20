"""
Self-hosted JWT Authentication Router.

Provides login, registration, token refresh, current user profile, and logout
using app.security (bcrypt + HS256 JWT) with Redis-backed refresh token revocation
and zero external SaaS dependencies.
"""

from __future__ import annotations

import hashlib
import logging
from typing import Optional, Set

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.core.config import get_settings
from app.security import (
    LoginRequest,
    SignupRequest,
    TokenResponse,
    TokenType,
    User,
    authenticate_user,
    create_token_response,
    get_current_active_user,
    get_user_by_username,
    register_user,
    verify_token,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


class _RefreshTokenBlacklist:
    """Stores revoked refresh token digests in Redis (with in-memory fallback)."""

    _KEY_PREFIX = "darpan:revoked_refresh:"

    def __init__(self) -> None:
        self._memory_fallback: Set[str] = set()
        self._redis_client: Optional[object] = None
        self._redis_checked = False

    def _get_redis(self):
        if self._redis_checked:
            return self._redis_client
        self._redis_checked = True
        try:
            import redis

            settings = get_settings()
            client = redis.from_url(settings.redis.url, socket_connect_timeout=1.5)
            client.ping()
            self._redis_client = client
            logger.info("Auth refresh token blacklist connected to Redis.")
        except Exception as exc:
            logger.warning(
                "Redis unavailable for token revocation; using in-memory fallback: %s",
                exc,
            )
            self._redis_client = None
        return self._redis_client

    def _digest(self, token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    def revoke(self, token: str) -> None:
        digest = self._digest(token)
        client = self._get_redis()
        if client is not None:
            try:
                ttl_seconds = get_settings().auth.refresh_token_expire_days * 86400
                client.setex(f"{self._KEY_PREFIX}{digest}", ttl_seconds, "1")
                return
            except Exception as exc:
                logger.warning("Redis revoke failed; falling back to memory: %s", exc)
        self._memory_fallback.add(digest)

    def is_revoked(self, token: str) -> bool:
        digest = self._digest(token)
        client = self._get_redis()
        if client is not None:
            try:
                return bool(client.exists(f"{self._KEY_PREFIX}{digest}"))
            except Exception as exc:
                logger.warning("Redis lookup failed; checking memory fallback: %s", exc)
        return digest in self._memory_fallback


_blacklist = _RefreshTokenBlacklist()


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: SignupRequest) -> TokenResponse:
    """Register a new user and return access + refresh JWTs."""
    user = register_user(payload)
    return create_token_response(user)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest) -> TokenResponse:
    """Authenticate with username and password to obtain JWTs."""
    user = authenticate_user(payload.username, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return create_token_response(user)


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(payload: RefreshRequest) -> TokenResponse:
    """Exchange a valid refresh token for a fresh token pair."""
    if _blacklist.is_revoked(payload.refresh_token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked",
        )

    token_data = verify_token(payload.refresh_token, expected_type=TokenType.REFRESH)
    if not token_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user = get_user_by_username(token_data.username)
    if not user or user.disabled:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or disabled",
        )

    _blacklist.revoke(payload.refresh_token)
    return create_token_response(user)


@router.get("/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_active_user)) -> User:
    """Return the currently authenticated user's profile."""
    return current_user


@router.post("/logout")
def logout(payload: LogoutRequest | None = None) -> dict:
    """Revoke a refresh token on logout."""
    if payload and payload.refresh_token:
        _blacklist.revoke(payload.refresh_token)
    return {"status": "logged_out"}
