"""
JWT authentication, password hashing, and Hugging Face token validation.
"""

import hashlib
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from enum import Enum

from pydantic import BaseModel
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.security.config import (
    SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS, JWT_ISSUER, JWT_AUDIENCE,
)

logger = logging.getLogger(__name__)

try:
    import jwt as jwt_lib
    JWT_AVAILABLE = True
except ImportError:
    JWT_AVAILABLE = False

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

    def simple_hash(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()


def validate_hf_token(token: str) -> bool:
    """Validate a Hugging Face token."""
    if not HF_HUB_AVAILABLE:
        logger.warning("Hugging Face Hub not available for token validation")
        return False

    try:
        api = HfApi()
        user = api.whoami(token)
        return user is not None
    except Exception as e:
        logger.warning(f"HF token validation failed: {str(e)}")
        return False


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if BCRYPT_AVAILABLE:
        return pwd_context.verify(plain_password, hashed_password)
    else:
        return simple_hash(plain_password) == hashed_password


def get_password_hash(password: str) -> str:
    if BCRYPT_AVAILABLE:
        return pwd_context.hash(password)
    else:
        return simple_hash(password)


class TokenType(str, Enum):
    ACCESS = "access"
    REFRESH = "refresh"


class TokenData(BaseModel):
    sub: str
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
    if not JWT_AVAILABLE:
        raise RuntimeError("PyJWT is not available")

    from fastapi import HTTPException, status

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
