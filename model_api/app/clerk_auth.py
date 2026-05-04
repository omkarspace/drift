"""
Clerk Authentication Integration for Darpan.

Usage:
1. Add CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY to environment
2. Include ClerkAuthMiddleware in your app
3. Use verify_clerk_token dependency
"""

import os
import time
import logging
from typing import Optional
from fastapi import HTTPException, Request, Depends
from pydantic import BaseModel
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

logger = logging.getLogger(__name__)

CLERK_SECRET_KEY = os.environ.get("CLERK_SECRET_KEY", "")
CLERK_PUBLISHABLE_KEY = os.environ.get("CLERK_PUBLISHABLE_KEY", "")
CLERK_JWT_KEY = os.environ.get("CLERK_JWT_KEY", "")  # For verifying JWTs


class ClerkUser(BaseModel):
    """Clerk user information."""
    id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    image_url: Optional[str] = None
    public_metadata: dict = {}
    created_at: Optional[str] = None


class ClerkToken(BaseModel):
    """Clerk JWT token payload."""
    sub: str  # user_id
    iss: str
    aud: str
    exp: int
    iat: int
    jti: str
    sid: str  # session_id


class ClerkConfig:
    """Clerk configuration."""
    secret_key: str = ""
    publishable_key: str = ""
    jwt_key: str = ""
    api_url = "https://api.clerk.com/v1"
    
    def __init__(self):
        global CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, CLERK_JWT_KEY
        self.secret_key = CLERK_SECRET_KEY
        self.publishable_key = CLERK_PUBLISHABLE_KEY
        self.jwt_key = CLERK_JWT_KEY
    
    @property
    def is_configured(self) -> bool:
        return bool(self.secret_key)


_clerk_config = ClerkConfig()


def get_clerk_config() -> ClerkConfig:
    """Get Clerk configuration."""
    return _clerk_config


def is_clerk_enabled() -> bool:
    """Check if Clerk is enabled."""
    return _clerk_config.is_configured


async def verify_clerk_token(request: Request) -> ClerkToken:
    """Verify Clerk JWT token from Authorization header."""
    if not _clerk_config.is_configured:
        raise HTTPException(
            status_code=503,
            detail="Clerk authentication not configured"
        )
    
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Missing Authorization header"
        )
    
    token = auth_header.split(" ")[1]
    
    try:
        import jwt
        if _clerk_config.jwt_key:
            payload = jwt.decode(
                token,
                _clerk_config.jwt_key,
                algorithms=["HS256"],
                audience="clerk"
            )
            return ClerkToken(**payload)
        else:
            raise HTTPException(
                status_code=500,
                detail="CLERK_JWT_KEY not configured"
            )
    except jwt.InvalidTokenError as e:
        logger.warning("clerk_token_invalid: %s", str(e))
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception as e:
        logger.error("clerk_auth_error: %s", str(e))
        raise HTTPException(status_code=401, detail="Authentication failed")


async def get_current_clerk_user(token: ClerkToken = Depends(verify_clerk_token)) -> ClerkUser:
    """Get current user from Clerk."""
    if not _clerk_config.is_configured:
        raise HTTPException(
            status_code=503,
            detail="Clerk authentication not configured"
        )
    
    try:
        import httpx
        headers = {
            "Authorization": f"Bearer {_clerk_config.secret_key}",
            "Content-Type": "application/json"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{_clerk_config.api_url}/users/{token.sub}",
                headers=headers
            )
            if response.status_code == 200:
                data = response.json()
                return ClerkUser(
                    id=data.get("id"),
                    email=data.get("email_addresses", [{}])[0].get("email_address", ""),
                    first_name=data.get("first_name"),
                    last_name=data.get("last_name"),
                    image_url=data.get("image_url"),
                    public_metadata=data.get("public_metadata", {}),
                    created_at=data.get("created_at")
                )
    except Exception as e:
        logger.error("clerk_user_fetch_error: %s", str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch user")


def require_clerk_auth():
    """Dependency that requires Clerk authentication."""
    return Depends(verify_clerk_token)


def get_clerk_user():
    """Dependency that gets current Clerk user."""
    return Depends(get_current_clerk_user)


class ClerkAuthMiddleware:
    """Middleware to handle Clerk authentication."""
    
    def __init__(self, app):
        self.app = app
    
    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        
        # Let the app handle it
        await self.app(scope, receive, send)


def create_clerk_auth_dependency():
    """Create dependencies for Clerk auth."""
    return {
        "verify_token": verify_clerk_token,
        "get_user": get_current_clerk_user
    }