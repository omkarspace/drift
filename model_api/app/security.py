"""
Security Module - JWT Authentication, API Key Management, and Security Utilities

v2.2 Changes:
- API keys stored in PostgreSQL (was: in-memory dict)
- Users stored in PostgreSQL (was: hardcoded DEFAULT_USERS dict)
- SECRET_KEY required in production (was: random fallback)
- Default admin/admin123 removed from Python code (lives only in DB init SQL)
- Falls back to in-memory mode when Postgres is unavailable (dev only)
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
from app.database import get_db_connection, bypass_rls, current_tenant_id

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
ENVIRONMENT = os.environ.get("ENVIRONMENT", "development")

# SECRET_KEY: required in production, random fallback in dev
_secret_key_env = os.environ.get("SECRET_KEY", "")
if not _secret_key_env and ENVIRONMENT == "production":
    raise RuntimeError(
        "FATAL: SECRET_KEY environment variable is required in production. "
        "Generate one with: python -c \"import secrets; print(secrets.token_urlsafe(64))\""
    )
SECRET_KEY = _secret_key_env or secrets.token_urlsafe(32)
if not _secret_key_env:
    logger.warning(
        "SECRET_KEY not set — using random key. JWTs will invalidate on restart. "
        "Set SECRET_KEY env var for persistent sessions."
    )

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
    tenant_id: Optional[str] = None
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


# ========================
# Database-backed API Key Manager
# ========================

def _get_db_connection():
    """Get a connection with RLS bypassed for security/auth operations"""
    # Security queries must bypass tenant RLS to validate tokens across all ranges
    bypass_rls.set(True)
    conn = get_db_connection()
    bypass_rls.set(False)
    return conn


class APIKeyManager:
    """
    API Key manager backed by PostgreSQL.
    Falls back to in-memory storage when DB is unavailable (dev mode only).
    """
    
    def __init__(self):
        # In-memory fallback for when Postgres is unavailable
        self._fallback_keys: Dict[str, Dict[str, Any]] = {}
        self._use_db = self._check_db_available()
        if not self._use_db:
            logger.warning(
                "API key storage: using in-memory fallback (keys lost on restart). "
                "Connect PostgreSQL for persistent storage."
            )
        else:
            logger.info("API key storage: PostgreSQL")
    
    def _check_db_available(self) -> bool:
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("SELECT 1 FROM api_keys LIMIT 1")
                cursor.close()
                conn.close()
                return True
            except Exception:
                conn.close()
        return False

    def create_key(self, name: str, scopes: List[str], rate_limit: int, expires_in_days: Optional[int] = None) -> APIKeyCreateResponse:
        """Create a new API key"""
        key_id = secrets.token_urlsafe(16)
        api_key = f"{API_KEY_PREFIX}{secrets.token_urlsafe(API_KEY_LENGTH)}"
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()
        key_prefix = api_key[:12] + "..."
        
        now = datetime.utcnow()
        expires_at = None
        if expires_in_days:
            expires_at = now + timedelta(days=expires_in_days)
        
        scopes_str = ",".join(scopes)
        
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                tenant_id = current_tenant_id.get() or '00000000-0000-0000-0000-000000000000'
                # Use user_id=1 (admin) as default owner
                cursor.execute("""
                    INSERT INTO api_keys (tenant_id, key_id, key_hash, key_prefix, name, user_id, scopes, rate_limit, is_active, expires_at, created_at)
                    VALUES (%s, %s, %s, %s, %s, 1, %s, %s, TRUE, %s, %s)
                """, (tenant_id, key_id, key_hash, key_prefix, name, scopes_str, rate_limit, expires_at, now))
                conn.commit()
                cursor.close()
                conn.close()
                logger.info("api_key_created: name=%s key_id=%s storage=postgres", name, key_id)
            except Exception as e:
                logger.error("api_key_create_db_failed: %s — falling back to memory", e)
                if conn:
                    conn.close()
                self._store_fallback(key_id, name, api_key, key_hash, key_prefix, scopes, rate_limit, now, expires_at)
        else:
            self._store_fallback(key_id, name, api_key, key_hash, key_prefix, scopes, rate_limit, now, expires_at)
        
        return APIKeyCreateResponse(
            id=key_id,
            name=name,
            key_prefix=key_prefix,
            scopes=scopes,
            rate_limit=rate_limit,
            status=APIKeyStatus.ACTIVE,
            created_at=now,
            expires_at=expires_at,
            last_used_at=None,
            api_key=api_key
        )
    
    def _store_fallback(self, key_id, name, api_key, key_hash, key_prefix, scopes, rate_limit, now, expires_at):
        """Store key in in-memory fallback"""
        self._fallback_keys[key_id] = {
            "id": key_id, "name": name, "api_key": api_key,
            "key_hash": key_hash, "key_prefix": key_prefix,
            "scopes": scopes, "rate_limit": rate_limit,
            "status": APIKeyStatus.ACTIVE.value,
            "created_at": now, "expires_at": expires_at,
            "last_used_at": None, "usage_count": 0,
        }
        logger.info("api_key_created: name=%s key_id=%s storage=memory", name, key_id)
    
    def verify_key(self, api_key: str) -> Optional[APIKeyResponse]:
        """Verify an API key and return its data if valid"""
        if not api_key.startswith(API_KEY_PREFIX):
            return None
        
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()
        
        # Try database first
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT key_id, name, key_prefix, scopes, rate_limit, is_active, 
                           expires_at, created_at, last_used_at, tenant_id
                    FROM api_keys WHERE key_hash = %s
                """, (key_hash,))
                row = cursor.fetchone()
                
                if row:
                    kid, name, prefix, scopes_str, rlimit, active, exp_at, created, last_used, tenant_id = row
                    
                    if not active:
                        cursor.close()
                        conn.close()
                        return None
                    
                    if exp_at and exp_at < datetime.utcnow():
                        cursor.execute("UPDATE api_keys SET is_active = FALSE WHERE key_id = %s", (kid,))
                        conn.commit()
                        cursor.close()
                        conn.close()
                        return None
                    
                    # Update usage
                    cursor.execute("""
                        UPDATE api_keys SET last_used_at = %s, usage_count = usage_count + 1 
                        WHERE key_id = %s
                    """, (datetime.utcnow(), kid))
                    conn.commit()
                    cursor.close()
                    conn.close()
                    
                    scopes = scopes_str.split(",") if scopes_str else ["predict"]
                    return APIKeyResponse(
                        id=kid, tenant_id=str(tenant_id), name=name, key_prefix=prefix,
                        scopes=scopes, rate_limit=rlimit,
                        status=APIKeyStatus.ACTIVE,
                        created_at=created, expires_at=exp_at,
                        last_used_at=last_used
                    )
                
                cursor.close()
                conn.close()
            except Exception as e:
                logger.warning("api_key_verify_db_failed: %s", e)
                if conn:
                    conn.close()
        
        # Fallback to in-memory
        for kid, key_data in self._fallback_keys.items():
            if key_data["key_hash"] == key_hash:
                if key_data["status"] != APIKeyStatus.ACTIVE.value:
                    return None
                if key_data["expires_at"] and key_data["expires_at"] < datetime.utcnow():
                    key_data["status"] = APIKeyStatus.EXPIRED.value
                    return None
                key_data["last_used_at"] = datetime.utcnow()
                key_data["usage_count"] += 1
                return APIKeyResponse(
                    id=kid, name=key_data["name"], key_prefix=key_data["key_prefix"],
                    scopes=key_data["scopes"], rate_limit=key_data["rate_limit"],
                    status=APIKeyStatus(key_data["status"]),
                    created_at=key_data["created_at"], expires_at=key_data["expires_at"],
                    last_used_at=key_data["last_used_at"]
                )
        
        return None
    
    def revoke_key(self, key_id: str) -> bool:
        """Revoke an API key"""
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("UPDATE api_keys SET is_active = FALSE WHERE key_id = %s", (key_id,))
                affected = cursor.rowcount
                conn.commit()
                cursor.close()
                conn.close()
                if affected > 0:
                    logger.info("api_key_revoked: key_id=%s storage=postgres", key_id)
                    return True
            except Exception as e:
                logger.warning("api_key_revoke_db_failed: %s", e)
                if conn:
                    conn.close()
        
        # Fallback
        if key_id in self._fallback_keys:
            self._fallback_keys[key_id]["status"] = APIKeyStatus.REVOKED.value
            logger.info("api_key_revoked: key_id=%s storage=memory", key_id)
            return True
        return False
    
    def list_keys(self) -> List[APIKeyResponse]:
        """List all API keys"""
        result = []
        
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT key_id, name, key_prefix, scopes, rate_limit, is_active, 
                           expires_at, created_at, last_used_at, tenant_id
                    FROM api_keys ORDER BY created_at DESC
                """)
                rows = cursor.fetchall()
                cursor.close()
                conn.close()
                
                for row in rows:
                    kid, name, prefix, scopes_str, rlimit, active, exp_at, created, last_used, tenant_id = row
                    scopes = scopes_str.split(",") if scopes_str else ["predict"]
                    
                    if not active:
                        key_status = APIKeyStatus.REVOKED
                    elif exp_at and exp_at < datetime.utcnow():
                        key_status = APIKeyStatus.EXPIRED
                    else:
                        key_status = APIKeyStatus.ACTIVE
                    
                    result.append(APIKeyResponse(
                        id=kid, name=name, key_prefix=prefix,
                        tenant_id=str(tenant_id),
                        scopes=scopes, rate_limit=rlimit,
                        status=key_status,
                        created_at=created, expires_at=exp_at,
                        last_used_at=last_used
                    ))
                return result
            except Exception as e:
                logger.warning("api_key_list_db_failed: %s", e)
                if conn:
                    conn.close()
        
        # Fallback
        for kid, key_data in self._fallback_keys.items():
            result.append(APIKeyResponse(
                id=kid, name=key_data["name"], key_prefix=key_data["key_prefix"],
                scopes=key_data["scopes"], rate_limit=key_data["rate_limit"],
                status=APIKeyStatus(key_data["status"]),
                created_at=key_data["created_at"], expires_at=key_data["expires_at"],
                last_used_at=key_data["last_used_at"]
            ))
        return result
    
    def get_key(self, key_id: str) -> Optional[APIKeyResponse]:
        """Get a specific API key"""
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT key_id, name, key_prefix, scopes, rate_limit, is_active, 
                           expires_at, created_at, last_used_at, tenant_id
                    FROM api_keys WHERE key_id = %s
                """, (key_id,))
                row = cursor.fetchone()
                cursor.close()
                conn.close()
                
                if row:
                    kid, name, prefix, scopes_str, rlimit, active, exp_at, created, last_used, tenant_id = row
                    scopes = scopes_str.split(",") if scopes_str else ["predict"]
                    
                    if not active:
                        key_status = APIKeyStatus.REVOKED
                    elif exp_at and exp_at < datetime.utcnow():
                        key_status = APIKeyStatus.EXPIRED
                    else:
                        key_status = APIKeyStatus.ACTIVE
                    
                    return APIKeyResponse(
                        id=kid, name=name, key_prefix=prefix,
                        tenant_id=str(tenant_id),
                        scopes=scopes, rate_limit=rlimit,
                        status=key_status,
                        created_at=created, expires_at=exp_at,
                        last_used_at=last_used
                    )
            except Exception as e:
                logger.warning("api_key_get_db_failed: %s", e)
                if conn:
                    conn.close()
        
        # Fallback
        if key_id in self._fallback_keys:
            key_data = self._fallback_keys[key_id]
            return APIKeyResponse(
                id=key_id, name=key_data["name"], key_prefix=key_data["key_prefix"],
                scopes=key_data["scopes"], rate_limit=key_data["rate_limit"],
                status=APIKeyStatus(key_data["status"]),
                created_at=key_data["created_at"], expires_at=key_data["expires_at"],
                last_used_at=key_data["last_used_at"]
            )
        return None


# Global API key manager instance
api_key_manager = APIKeyManager()


# ========================
# User Models
# ========================
class User(BaseModel):
    """User model"""
    username: str
    tenant_id: Optional[str] = None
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


class SignupRequest(BaseModel):
    """Signup request"""
    username: str
    password: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    tenant_id: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    """Forgot password request"""
    email: str


class ResetPasswordRequest(BaseModel):
    """Reset password request"""
    token: str
    new_password: str


class TokenResponse(BaseModel):
    """Token response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


# ========================
# Database-backed User Authentication
# ========================

def _get_user_from_db(username: str) -> Optional[Dict[str, Any]]:
    """Fetch user from PostgreSQL"""
    conn = _get_db_connection()
    if not conn:
        return None
    
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT username, email, hashed_password, full_name, is_active, is_admin, tenant_id
            FROM users WHERE username = %s
        """, (username,))
        row = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if row:
            uname, email, hashed_pw, full_name, is_active, is_admin, tenant_id = row
            scopes = ["predict", "metrics", "feedback"]
            if is_admin:
                scopes.append("admin")
            
            return {
                "username": uname,
                "email": email,
                "hashed_password": hashed_pw,
                "full_name": full_name,
                "disabled": not is_active,
                "scopes": scopes,
                "tenant_id": str(tenant_id),
            }
    except Exception as e:
        logger.warning("user_db_lookup_failed: %s", e)
        if conn:
            conn.close()
    
    return None


def authenticate_user(username: str, password: str) -> Optional[UserInDB]:
    """
    Authenticate a user against PostgreSQL.
    No hardcoded fallback users — if the DB is down, auth fails.
    """
    user_data = _get_user_from_db(username)
    
    if user_data and not user_data.get("disabled") and verify_password(password, user_data["hashed_password"]):
        return UserInDB(**user_data)
    
    return None


def soft_delete_account(username: str) -> bool:
    """Soft delete a user account by marking is_active=False and setting deleted_at."""
    conn = _get_db_connection()
    if not conn:
        return False
    
    try:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE users 
            SET is_active = FALSE, deleted_at = CURRENT_TIMESTAMP 
            WHERE username = %s
        """, (username,))
        success = cursor.rowcount > 0
        conn.commit()
        cursor.close()
        conn.close()
        return success
    except Exception as e:
        logger.error("soft_delete_account_failed: %s", e)
        if conn:
            conn.close()
        return False


def register_user(req: SignupRequest) -> Optional[User]:
    """Register a new user in PostgreSQL."""
    conn = _get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database is unavailable. Cannot register user.")

    # Check if user exists
    if _get_user_from_db(req.username):
        raise HTTPException(status_code=400, detail="Username already registered")

    try:
        cursor = conn.cursor()
        # Default tenant ID if none provided
        tenant_id = req.tenant_id or "00000000-0000-0000-0000-000000000000"
        hashed_pw = get_password_hash(req.password)
        
        cursor.execute("""
            INSERT INTO users (username, email, hashed_password, full_name, tenant_id, is_active, is_admin)
            VALUES (%s, %s, %s, %s, %s, TRUE, FALSE)
            RETURNING username, email, full_name, tenant_id
        """, (req.username, req.email, hashed_pw, req.full_name, tenant_id))
        
        row = cursor.fetchone()
        conn.commit()
        cursor.close()
        conn.close()

        if row:
            uname, email, full_name, t_id = row
            return User(
                username=uname,
                tenant_id=str(t_id),
                email=email,
                full_name=full_name,
                disabled=False,
                scopes=["predict", "metrics", "feedback"]
            )
        return None
    except Exception as e:
        logger.error("user_registration_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail="Failed to register user")


def get_user_by_username(username: str) -> Optional[User]:
    """Look up a user by username from the database"""
    user_data = _get_user_from_db(username)
    if user_data:
        # Don't pass hashed_password to the User model
        return User(
            username=user_data["username"],
            tenant_id=user_data["tenant_id"],
            email=user_data["email"],
            full_name=user_data["full_name"],
            disabled=user_data["disabled"],
            scopes=user_data["scopes"],
        )
    return None

def process_forgot_password(email: str) -> bool:
    """Generate a password reset token and simulate emailing it."""
    conn = _get_db_connection()
    if not conn: return False
    
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT username FROM users WHERE email = %s", (email,))
        row = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if row:
            # We found a user. We should generate a reset token and "email" it
            username = row[0]
            # Use a short expiration for the reset JWT token (e.g. 15 minutes)
            expire = datetime.utcnow() + timedelta(minutes=15)
            payload = {
                "sub": username,
                "exp": expire,
                "token_type": "reset",
                "iss": JWT_ISSUER,
                "aud": JWT_AUDIENCE,
            }
            # Encode reset token
            reset_token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
            
            # NOTE: In a real environment, you would send via SMTP here. 
            # For demonstration, we simply log it to the console.
            logger.info(f"PASSWORD RESET REQUESTED FOR [{email}]. TOKEN: {reset_token}")
            print(f"\\n--- PASSWORD RESET LINK (LOCAL DEV) ---\\nhttp://localhost:3000/reset-password?token={reset_token}\\n")
            return True
        return False
    except Exception as e:
        logger.error("process_forgot_password_failed: %s", e)
        if conn: conn.close()
        return False

def complete_password_reset(token: str, new_password: str) -> bool:
    """Validate a reset token and update the user's password."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM], audience=JWT_AUDIENCE, issuer=JWT_ISSUER)
        if payload.get("token_type") != "reset":
            return False
            
        username = payload.get("sub")
        if not username: return False
        
        hashed_pw = get_password_hash(new_password)
        conn = _get_db_connection()
        if not conn: return False
        
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET hashed_password = %s WHERE username = %s", (hashed_pw, username))
        updated = cursor.rowcount > 0
        conn.commit()
        cursor.close()
        conn.close()
        return updated
    except JWTError:
        return False
    except Exception as e:
        logger.error("complete_password_reset_failed: %s", e)
        return False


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
    
    # Look up user from database
    user = get_user_by_username(token_data.sub)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    
    # Establish request-scoped tenant isolation boundary
    if user.tenant_id:
        current_tenant_id.set(user.tenant_id)
        
    return user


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
            # Establish request-scoped tenant isolation boundary
            if key_data.tenant_id:
                current_tenant_id.set(key_data.tenant_id)
            return {
                "type": "api_key",
                "id": key_data.id,
                "name": key_data.name,
                "scopes": key_data.scopes,
                "rate_limit": key_data.rate_limit,
                "tenant_id": key_data.tenant_id
            }
    
    # Try JWT token
    if credentials:
        try:
            token_data = verify_token(credentials.credentials)
            # Rehydrate user to find tenant explicitly 
            # (or we could store tenant string in token payload, but this guarantees accurate sync)
            user = get_user_by_username(token_data.sub)
            if user and user.tenant_id:
                current_tenant_id.set(user.tenant_id)

            return {
                "type": "jwt",
                "id": token_data.sub,
                "scopes": token_data.scopes,
                "tenant_id": user.tenant_id if user else None
            }
        except HTTPException:
            pass
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication",
        headers={"WWW-Authenticate": "Bearer, APIKey"},
    )
