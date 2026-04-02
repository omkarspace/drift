"""
Security Module - JWT Authentication, API Key Management, and Security Utilities
"""

import os
import logging
import hashlib
import secrets
import json
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from enum import Enum

from pydantic import BaseModel, Field
from fastapi import HTTPException, status, Depends, Request
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from passlib.context import CryptContext

logger = logging.getLogger(__name__)

# Try to import optional dependencies
try:
    import jwt as jwt_lib
    JWT_AVAILABLE = True
except ImportError:
    JWT_AVAILABLE = False

# Try to import Hugging Face Hub for token validation
try:
    from huggingface_hub import HfApi
    HF_HUB_AVAILABLE = True
except ImportError:
    HF_HUB_AVAILABLE = False

try:
    from passlib.hash import bcrypt
    BCRYPT_AVAILABLE = True
except ImportError:
    BCRYPT_AVAILABLE = False
    # Fallback simple hash
    def simple_hash(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()


# ========================
# Hugging Face Token Validation
# ========================
def validate_hf_token(token: str) -> bool:
    """Validate a Hugging Face token"""
    if not HF_HUB_AVAILABLE:
        logger.warning("Hugging Face Hub not available for token validation")
        return False
    
    try:
        api = HfApi()
        # Try to access user info to validate token
        user = api.whoami(token)
        return user is not None
    except Exception as e:
        logger.warning(f"HF token validation failed: {str(e)}")
        return False


# ========================
# Configuration
# ========================
SECRET_KEY = os.environ.get("SECRET_KEY", secrets.token_urlsafe(32))
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.environ.get("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

# JWT settings
JWT_ISSUER = os.environ.get("JWT_ISSUER", "ml-model-api")
JWT_AUDIENCE = os.environ.get("JWT_AUDIENCE", "ml-model-api")

# API Key settings
API_KEY_PREFIX = os.environ.get("API_KEY_PREFIX", "mlapi_")
API_KEY_LENGTH = int(os.environ.get("API_KEY_LENGTH", "32"))

# Rate limiting per user/API key
RATE_LIMIT_PER_USER = int(os.environ.get("RATE_LIMIT_PER_USER", "1000"))
RATE_LIMIT_PER_API_KEY = int(os.environ.get("RATE_LIMIT_PER_API_KEY", "500"))


# ========================
# Password Hashing
# ========================
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    if BCRYPT_AVAILABLE:
        return pwd_context.verify(plain_password, hashed_password)
    else:
        return simple_hash(plain_password) == hashed_password


def get_password_hash(password: str) -> str:
    """Hash a password"""
    if BCRYPT_AVAILABLE:
        return pwd_context.hash(password)
    else:
        return simple_hash(password)


# ========================
# JWT Token Management
# ========================
class TokenType(str, Enum):
    ACCESS = "access"
    REFRESH = "refresh"


class TokenData(BaseModel):
    """JWT token payload data"""
    sub: str  # Subject (user identifier)
    exp: datetime
    iat: datetime
    token_type: TokenType
    scopes: List[str] = []
    api_key_id: Optional[str] = None


def create_access_token(
    subject: str,
    scopes: List[str] = None,
    api_key_id: Optional[str] = None,
    additional_claims: Dict[str, Any] = None
) -> str:
    """Create a JWT access token"""
    if not JWT_AVAILABLE:
        raise RuntimeError("PyJWT is not available")
    
    now = datetime.utcnow()
    expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    payload = {
        "sub": subject,
        "exp": expire,
        "iat": now,
        "token_type": TokenType.ACCESS.value,
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "scopes": scopes or [],
    }
    
    if api_key_id:
        payload["api_key_id"] = api_key_id
    
    if additional_claims:
        payload.update(additional_claims)
    
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(
    subject: str,
    scopes: List[str] = None
) -> str:
    """Create a JWT refresh token"""
    if not JWT_AVAILABLE:
        raise RuntimeError("PyJWT is not available")
    
    now = datetime.utcnow()
    expire = now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    
    payload = {
        "sub": subject,
        "exp": expire,
        "iat": now,
        "token_type": TokenType.REFRESH.value,
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "scopes": scopes or [],
    }
    
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str) -> TokenData:
    """Verify and decode a JWT token"""
    if not JWT_AVAILABLE:
        raise RuntimeError("PyJWT is not available")
    
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            audience=JWT_AUDIENCE,
            issuer=JWT_ISSUER
        )
        
        return TokenData(
            sub=payload.get("sub"),
            exp=datetime.fromtimestamp(payload.get("exp")),
            iat=datetime.fromtimestamp(payload.get("iat")),
            token_type=TokenType(payload.get("token_type")),
            scopes=payload.get("scopes", []),
            api_key_id=payload.get("api_key_id")
        )
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ========================
# API Key Management
# ========================
class APIKeyStatus(str, Enum):
    ACTIVE = "active"
    REVOKED = "revoked"
    EXPIRED = "expired"


class APIKeyCreate(BaseModel):
    """Request model for creating an API key"""
    name: str = Field(..., description="Human-readable name for the API key")
    scopes: List[str] = Field(default=["predict"], description="Permissions for this key")
    rate_limit: int = Field(default=1000, description="Requests per hour")
    expires_in_days: Optional[int] = Field(default=None, description="Days until expiration")


class APIKeyResponse(BaseModel):
    """Response model for API key (contains the key only on creation)"""
    id: str
    name: str
    key_prefix: str  # First few characters for identification
    scopes: List[str]
    rate_limit: int
    status: APIKeyStatus
    created_at: datetime
    expires_at: Optional[datetime]
    last_used_at: Optional[datetime]


class APIKeyCreateResponse(APIKeyResponse):
    """Response model when creating a new API key (contains full key)"""
    api_key: str  # Full key - only shown on creation!


class APIKeyManager:
    """In-memory API key manager (can be extended to use database)"""
    
    def __init__(self):
        self._keys: Dict[str, Dict[str, Any]] = {}
        self._keys_by_name: Dict[str, str] = {}  # name -> id
    
    def create_key(self, name: str, scopes: List[str], rate_limit: int, expires_in_days: Optional[int] = None) -> APIKeyCreateResponse:
        """Create a new API key"""
        key_id = secrets.token_urlsafe(16)
        api_key = f"{API_KEY_PREFIX}{secrets.token_urlsafe(API_KEY_LENGTH)}"
        
        now = datetime.utcnow()
        expires_at = None
        if expires_in_days:
            expires_at = now + timedelta(days=expires_in_days)
        
        key_data = {
            "id": key_id,
            "name": name,
            "api_key": api_key,
            "key_hash": hashlib.sha256(api_key.encode()).hexdigest(),
            "key_prefix": api_key[:12] + "...",
            "scopes": scopes,
            "rate_limit": rate_limit,
            "status": APIKeyStatus.ACTIVE.value,
            "created_at": now,
            "expires_at": expires_at,
            "last_used_at": None,
            "usage_count": 0,
        }
        
        self._keys[key_id] = key_data
        self._keys_by_name[name] = key_id
        
        return APIKeyCreateResponse(
            id=key_id,
            name=name,
            key_prefix=key_data["key_prefix"],
            scopes=scopes,
            rate_limit=rate_limit,
            status=APIKeyStatus.ACTIVE,
            created_at=now,
            expires_at=expires_at,
            last_used_at=None,
            api_key=api_key
        )
    
    def verify_key(self, api_key: str) -> Optional[APIKeyResponse]:
        """Verify an API key and return its data if valid"""
        if not api_key.startswith(API_KEY_PREFIX):
            return None
        
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()
        
        for key_id, key_data in self._keys.items():
            if key_data["key_hash"] == key_hash:
                # Check status
                if key_data["status"] != APIKeyStatus.ACTIVE.value:
                    return None
                
                # Check expiration
                if key_data["expires_at"] and key_data["expires_at"] < datetime.utcnow():
                    key_data["status"] = APIKeyStatus.EXPIRED.value
                    return None
                
                # Update usage
                key_data["last_used_at"] = datetime.utcnow()
                key_data["usage_count"] += 1
                
                return APIKeyResponse(
                    id=key_id,
                    name=key_data["name"],
                    key_prefix=key_data["key_prefix"],
                    scopes=key_data["scopes"],
                    rate_limit=key_data["rate_limit"],
                    status=APIKeyStatus(key_data["status"]),
                    created_at=key_data["created_at"],
                    expires_at=key_data["expires_at"],
                    last_used_at=key_data["last_used_at"]
                )
        
        return None
    
    def revoke_key(self, key_id: str) -> bool:
        """Revoke an API key"""
        if key_id in self._keys:
            self._keys[key_id]["status"] = APIKeyStatus.REVOKED.value
            return True
        return False
    
    def list_keys(self) -> List[APIKeyResponse]:
        """List all API keys"""
        result = []
        for key_id, key_data in self._keys.items():
            result.append(APIKeyResponse(
                id=key_id,
                name=key_data["name"],
                key_prefix=key_data["key_prefix"],
                scopes=key_data["scopes"],
                rate_limit=key_data["rate_limit"],
                status=APIKeyStatus(key_data["status"]),
                created_at=key_data["created_at"],
                expires_at=key_data["expires_at"],
                last_used_at=key_data["last_used_at"]
            ))
        return result
    
    def get_key(self, key_id: str) -> Optional[APIKeyResponse]:
        """Get a specific API key"""
        if key_id in self._keys:
            key_data = self._keys[key_id]
            return APIKeyResponse(
                id=key_id,
                name=key_data["name"],
                key_prefix=key_data["key_prefix"],
                scopes=key_data["scopes"],
                rate_limit=key_data["rate_limit"],
                status=APIKeyStatus(key_data["status"]),
                created_at=key_data["created_at"],
                expires_at=key_data["expires_at"],
                last_used_at=key_data["last_used_at"]
            )
        return None


# Global API key manager instance
api_key_manager = APIKeyManager()


# ========================
# OAuth2 Password Flow
# ========================
class User(BaseModel):
    """User model"""
    username: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    disabled: bool = False
    scopes: List[str] = []


class UserInDB(User):
    """User with hashed password"""
    hashed_password: str


class LoginRequest(BaseModel):
    """Login request"""
    username: str
    password: str


class TokenResponse(BaseModel):
    """Token response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


# In-memory user store (should be replaced with database)
# Default test user: admin / admin123
DEFAULT_USERS = {
    "admin": {
        "username": "admin",
        "hashed_password": get_password_hash("admin123"),
        "email": "admin@example.com",
        "full_name": "Administrator",
        "disabled": False,
        "scopes": ["admin", "predict", "metrics", "feedback"]
    }
}


def authenticate_user(username: str, password: str) -> Optional[UserInDB]:
    """Authenticate a user"""
    if username in DEFAULT_USERS:
        user_data = DEFAULT_USERS[username]
        if verify_password(password, user_data["hashed_password"]):
            return UserInDB(**user_data)
    return None


def create_token_response(user: User) -> TokenResponse:
    """Create token response for a user"""
    access_token = create_access_token(
        subject=user.username,
        scopes=user.scopes
    )
    refresh_token = create_refresh_token(
        subject=user.username,
        scopes=user.scopes
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


# ========================
# Security Dependencies
# ========================
security = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> User:
    """Get current authenticated user from JWT token"""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token_data = verify_token(credentials.credentials)
    
    if token_data.sub not in DEFAULT_USERS:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    
    user_data = DEFAULT_USERS[token_data.sub]
    return User(**user_data)


async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """Get current active user"""
    if current_user.disabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    return current_user


def require_scope(required_scope: str):
    """Dependency factory for requiring specific scopes"""
    async def scope_checker(user: User = Depends(get_current_active_user)):
        if required_scope not in user.scopes and "admin" not in user.scopes:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required scope: {required_scope}"
            )
        return user
    return scope_checker


async def verify_api_key_or_token(
    api_key: Optional[str] = Depends(api_key_header),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> Dict[str, Any]:
    """Verify either API key or JWT token"""
    # Try API key first
    if api_key:
        key_data = api_key_manager.verify_key(api_key)
        if key_data:
            return {
                "type": "api_key",
                "id": key_data.id,
                "name": key_data.name,
                "scopes": key_data.scopes,
                "rate_limit": key_data.rate_limit
            }
    
    # Try JWT token
    if credentials:
        try:
            token_data = verify_token(credentials.credentials)
            return {
                "type": "jwt",
                "id": token_data.sub,
                "scopes": token_data.scopes
            }
        except HTTPException:
            pass
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication",
        headers={"WWW-Authenticate": "Bearer, APIKey"},
    )
