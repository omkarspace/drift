"""
Supabase Authentication Module for FastAPI Backend
Handles JWT verification and user management with Supabase
SECURED: Proper JWT signature verification and RBAC implemented
"""

import os
import logging
from typing import Optional, Dict, Any, List, Set
from datetime import datetime
from enum import Enum
from functools import wraps

from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer(auto_error=False)

# Supabase configuration
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
SUPABASE_ANON_KEY = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
SUPABASE_JWT_SECRET = os.environ.get("SUPABASE_JWT_SECRET", "")
ENVIRONMENT = os.environ.get("ENVIRONMENT", "production").lower()

# Check if Supabase is configured
SUPABASE_ENABLED = bool(SUPABASE_URL and SUPABASE_JWT_SECRET)

# Security: Fail hard in production if JWT secret is not configured
if ENVIRONMENT == "production" and not SUPABASE_JWT_SECRET:
    raise ValueError(
        "CRITICAL: SUPABASE_JWT_SECRET not set in production! "
        "Token verification cannot proceed without a JWT secret."
    )


class SupabaseUser(BaseModel):
    """Supabase user model"""
    id: str
    email: Optional[str] = None
    email_confirmed_at: Optional[str] = None
    created_at: Optional[str] = None
    last_sign_in_at: Optional[str] = None
    app_metadata: Dict[str, Any] = {}
    user_metadata: Dict[str, Any] = {}
    aud: str = ""
    role: str = ""

    class Config:
        from_attributes = True


class TokenPayload(BaseModel):
    """JWT token payload from Supabase"""
    sub: str  # User ID
    email: Optional[str] = None
    exp: int  # Expiration timestamp
    iat: int  # Issued at
    aud: str = ""
    role: str = ""
    iss: str = ""  # Issuer (Supabase URL)
    user_metadata: Dict[str, Any] = {}
    app_metadata: Dict[str, Any] = {}

    class Config:
        from_attributes = True


# ========================
# RBAC - Role-Based Access Control
# ========================

class Role(str, Enum):
    """Application roles"""
    ADMIN = "admin"
    DATA_SCIENTIST = "data_scientist"
    ANALYST = "analyst"
    VIEWER = "viewer"
    SERVICE = "service"  # For machine-to-machine auth


class Permission(str, Enum):
    """Granular permissions"""
    # Model permissions
    MODEL_READ = "model:read"
    MODEL_WRITE = "model:write"
    MODEL_DELETE = "model:delete"
    MODEL_DEPLOY = "model:deploy"
    
    # Data permissions
    DATA_READ = "data:read"
    DATA_EXPORT = "data:export"
    DATA_WRITE = "data:write"
    
    # Alert permissions
    ALERT_READ = "alert:read"
    ALERT_WRITE = "alert:write"
    ALERT_ACKNOWLEDGE = "alert:acknowledge"
    
    # Admin permissions
    ADMIN_USERS = "admin:users"
    ADMIN_SETTINGS = "admin:settings"
    ADMIN_AUDIT = "admin:audit"


# Role to Permissions mapping
ROLE_PERMISSIONS: Dict[Role, Set[Permission]] = {
    Role.ADMIN: {
        Permission.MODEL_READ, Permission.MODEL_WRITE, Permission.MODEL_DELETE, Permission.MODEL_DEPLOY,
        Permission.DATA_READ, Permission.DATA_EXPORT, Permission.DATA_WRITE,
        Permission.ALERT_READ, Permission.ALERT_WRITE, Permission.ALERT_ACKNOWLEDGE,
        Permission.ADMIN_USERS, Permission.ADMIN_SETTINGS, Permission.ADMIN_AUDIT,
    },
    Role.DATA_SCIENTIST: {
        Permission.MODEL_READ, Permission.MODEL_WRITE, Permission.MODEL_DEPLOY,
        Permission.DATA_READ, Permission.DATA_EXPORT,
        Permission.ALERT_READ,
    },
    Role.ANALYST: {
        Permission.MODEL_READ,
        Permission.DATA_READ, Permission.DATA_EXPORT,
        Permission.ALERT_READ, Permission.ALERT_ACKNOWLEDGE,
    },
    Role.VIEWER: {
        Permission.MODEL_READ,
        Permission.DATA_READ,
        Permission.ALERT_READ,
    },
    Role.SERVICE: {
        Permission.MODEL_READ, Permission.MODEL_DEPLOY,
        Permission.DATA_READ, Permission.DATA_WRITE,
        Permission.ALERT_READ, Permission.ALERT_WRITE,
    },
}


class RBACManager:
    """
    Role-Based Access Control Manager
    Maps Supabase JWT roles to application permissions
    """
    
    @staticmethod
    def get_user_roles(token: TokenPayload) -> Set[Role]:
        """
        Extract roles from Supabase JWT token.
        Supports multiple role sources: app_metadata.roles, role claim
        """
        roles = set()
        
        # Check app_metadata.roles (array of roles)
        app_roles = token.app_metadata.get("roles", [])
        if isinstance(app_roles, list):
            for r in app_roles:
                try:
                    roles.add(Role(r))
                except ValueError:
                    logger.warning(f"Unknown role in token: {r}")
        
        # Check single role claim
        if token.role:
            try:
                roles.add(Role(token.role))
            except ValueError:
                logger.warning(f"Unknown role in token: {token.role}")
        
        # Default to viewer if no roles found
        if not roles:
            roles.add(Role.VIEWER)
            logger.info(f"No roles found in token, defaulting to viewer for user {token.sub}")
        
        return roles
    
    @staticmethod
    def get_permissions(roles: Set[Role]) -> Set[Permission]:
        """Get all permissions for a set of roles"""
        permissions = set()
        for role in roles:
            permissions.update(ROLE_PERMISSIONS.get(role, set()))
        return permissions
    
    @staticmethod
    def has_permission(roles: Set[Role], required_permission: Permission) -> bool:
        """Check if roles grant a specific permission"""
        permissions = RBACManager.get_permissions(roles)
        return required_permission in permissions
    
    @staticmethod
    def require_permission(required_permission: Permission):
        """Dependency for FastAPI endpoints that require specific permission"""
        async def checker(credentials: HTTPAuthorizationCredentials = Security(security)):
            token = await verify_supabase_token(credentials)
            roles = RBACManager.get_user_roles(token)
            
            if not RBACManager.has_permission(roles, required_permission):
                logger.warning(
                    f"Permission denied: user {token.sub} with roles {roles} "
                    f" lacks permission {required_permission}"
                )
                raise HTTPException(
                    status_code=403,
                    detail=f"Insufficient permissions. Required: {required_permission}"
                )
            
            return token
        return checker


async def verify_supabase_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security)
) -> TokenPayload:
    """
    Verify Supabase JWT token from Authorization header.
    
    In production, this should use the Supabase JWT secret to verify
    the token. For development, we can also verify using the auth endpoint.
    
    Args:
        credentials: HTTP Bearer token from Authorization header
        
    Returns:
        TokenPayload with verified user info
        
    Raises:
        HTTPException: If token is invalid or missing
    """
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Missing authorization token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    
    if not SUPABASE_ENABLED:
        # Supabase not configured, use fallback or deny
        raise HTTPException(
            status_code=503,
            detail="Supabase authentication not configured",
        )
    
    try:
        # Verify the JWT token
        # In production, you should use the JWT secret to verify the token
        # For now, we'll decode and validate the payload structure
        payload = await decode_supabase_token(token)
        
        if not payload:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired token",
            )
        
        return payload
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Token verification error: {e}")
        raise HTTPException(
            status_code=401,
            detail="Could not validate credentials",
        )


async def decode_supabase_token(token: str) -> Optional[TokenPayload]:
    """
    Decode and validate a Supabase JWT token with proper signature verification.
    
    SECURITY: This implementation properly verifies JWT signatures.
    - In production: Requires SUPABASE_JWT_SECRET to be set
    - Will NOT accept unsigned tokens
    
    Args:
        token: JWT token string
        
    Returns:
        TokenPayload if valid, None otherwise
    """
    # SECURITY: Fail if JWT_SECRET not configured in production
    if ENVIRONMENT == "production" and not SUPABASE_JWT_SECRET:
        logger.error("JWT verification failed: SUPABASE_JWT_SECRET not configured in production")
        return None
    
    if not SUPABASE_JWT_SECRET:
        # Non-production: allow with warning but still validate structure
        logger.warning(
            "JWT_SECRET not set - running in INSECURE mode. "
            "Token signature will NOT be verified. Set JWT_SECRET for production!"
        )
        # In development, we still validate structure but skip signature
        try:
            import jwt
            # Decode without verification (development only!)
            payload = jwt.decode(
                token, 
                options={"verify_signature": False, "verify_exp": True}
            )
            return TokenPayload(**payload)
        except Exception as e:
            logger.error(f"Error decoding token: {e}")
            return None
    
    try:
        import jwt
        
        # Supabase uses HS256 for JWT verification (HMAC with the JWT_SECRET)
        # RS256 is only for service role keys, not regular user tokens
        payload = jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=["HS256"],  # Supabase uses HS256
            audience=SUPABASE_ANON_KEY or None,
            issuer=SUPABASE_URL or None,
            options={
                "verify_signature": True,
                "verify_exp": True,
                "verify_iss": True,
                "verify_aud": bool(SUPABASE_ANON_KEY),
            }
        )
        return TokenPayload(**payload)
        
    except jwt.ExpiredSignatureError:
        logger.warning("Token has expired")
        return None
    except jwt.InvalidTokenError as e:
        logger.warning(f"Invalid token: {e}")
        return None
    except ImportError:
        logger.error("PyJWT not installed - install with: pip install PyJWT")
        return None
    except Exception as e:
        logger.error(f"Error decoding token: {e}")
        return None


async def get_current_user(
    token: TokenPayload = Depends(verify_supabase_token)
) -> Dict[str, Any]:
    """
    Get current authenticated user from token with RBAC.
    
    This endpoint can be used by the frontend to fetch user info
    after Supabase authentication.
    
    Args:
        token: Verified token payload
        
    Returns:
        User information dictionary including roles and permissions
    """
    roles = RBACManager.get_user_roles(token)
    permissions = RBACManager.get_permissions(roles)
    
    return {
        "user_id": token.sub,
        "email": token.email,
        "role": list(roles)[0].value if roles else "viewer",  # Primary role
        "roles": [r.value for r in roles],  # All roles
        "permissions": [p.value for p in permissions],  # All granted permissions
        "is_admin": Role.ADMIN in roles,
        "is_data_scientist": Role.DATA_SCIENTIST in roles,
        "user_metadata": token.user_metadata,
        "app_metadata": token.app_metadata,
    }


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security)
) -> Optional[Dict[str, Any]]:
    """
    Get user info if token is provided, otherwise return None.
    
    This is useful for endpoints that support both authenticated
    and unauthenticated access.
    
    Args:
        credentials: Optional HTTP Bearer token
        
    Returns:
        User info dict or None
    """
    if not credentials:
        return None
    
    try:
        token = await verify_supabase_token(credentials)
        return await get_current_user(token)
    except HTTPException:
        return None


def is_supabase_configured() -> bool:
    """Check if Supabase is properly configured"""
    return SUPABASE_ENABLED


def get_supabase_config() -> Dict[str, str]:
    """Get Supabase configuration (non-sensitive parts)"""
    return {
        "url": SUPABASE_URL,
        "enabled": str(SUPABASE_ENABLED),
    }


# ========================
# RBAC Exports for easy importing
# ========================

__all__ = [
    "verify_supabase_token",
    "decode_supabase_token",
    "get_current_user",
    "get_optional_user",
    "is_supabase_configured",
    "get_supabase_config",
    # RBAC
    "RBACManager",
    "Role",
    "Permission",
    "ROLE_PERMISSIONS",
    # Models
    "SupabaseUser",
    "TokenPayload",
]
