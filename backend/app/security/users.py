"""
User models, authentication, registration, and password reset.
"""

import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List

from pydantic import BaseModel
from jose import JWTError, jwt

from app.security.config import (
    SECRET_KEY,
    ALGORITHM,
    JWT_ISSUER,
    JWT_AUDIENCE,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    _get_db_connection,
)
from app.security.auth import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
)

logger = logging.getLogger(__name__)


class User(BaseModel):
    username: str
    tenant_id: Optional[str] = None
    email: Optional[str] = None
    full_name: Optional[str] = None
    disabled: bool = False
    scopes: List[str] = []


class UserInDB(User):
    hashed_password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class SignupRequest(BaseModel):
    username: str
    password: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    tenant_id: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


def _get_user_from_db(username: str) -> Optional[Dict[str, Any]]:
    conn = _get_db_connection()
    if not conn:
        return None

    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT username, email, hashed_password, full_name, is_active, is_admin, tenant_id
            FROM users WHERE username = %s
        """,
            (username,),
        )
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
    user_data = _get_user_from_db(username)

    if (
        user_data
        and not user_data.get("disabled")
        and verify_password(password, user_data["hashed_password"])
    ):
        return UserInDB(**user_data)

    return None


def soft_delete_account(username: str) -> bool:
    conn = _get_db_connection()
    if not conn:
        return False

    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE users 
            SET is_active = FALSE, deleted_at = CURRENT_TIMESTAMP 
            WHERE username = %s
        """,
            (username,),
        )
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
    from fastapi import HTTPException

    conn = _get_db_connection()
    if not conn:
        raise HTTPException(
            status_code=503, detail="Database is unavailable. Cannot register user."
        )

    if _get_user_from_db(req.username):
        raise HTTPException(status_code=400, detail="Username already registered")

    try:
        cursor = conn.cursor()
        tenant_id = req.tenant_id or "00000000-0000-0000-0000-000000000000"
        hashed_pw = get_password_hash(req.password)

        cursor.execute(
            """
            INSERT INTO users (username, email, hashed_password, full_name, tenant_id, is_active, is_admin)
            VALUES (%s, %s, %s, %s, %s, TRUE, FALSE)
            RETURNING username, email, full_name, tenant_id
        """,
            (req.username, req.email, hashed_pw, req.full_name, tenant_id),
        )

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
                scopes=["predict", "metrics", "feedback"],
            )
        return None
    except Exception as e:
        logger.error("user_registration_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail="Failed to register user")


def get_user_by_username(username: str) -> Optional[User]:
    user_data = _get_user_from_db(username)
    if user_data:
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
    conn = _get_db_connection()
    if not conn:
        return False

    try:
        cursor = conn.cursor()
        cursor.execute("SELECT username FROM users WHERE email = %s", (email,))
        row = cursor.fetchone()
        cursor.close()
        conn.close()

        if row:
            username = row[0]
            expire = datetime.utcnow() + timedelta(minutes=15)
            payload = {
                "sub": username,
                "exp": expire,
                "token_type": "reset",
                "iss": JWT_ISSUER,
                "aud": JWT_AUDIENCE,
            }
            reset_token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

            logger.info(f"PASSWORD RESET REQUESTED FOR [{email}]. TOKEN: {reset_token}")
            print(
                f"\n--- PASSWORD RESET LINK (LOCAL DEV) ---\nhttp://localhost:3000/reset-password?token={reset_token}\n"
            )
            return True
        return False
    except Exception as e:
        logger.error("process_forgot_password_failed: %s", e)
        if conn:
            conn.close()
        return False


def complete_password_reset(token: str, new_password: str) -> bool:
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            audience=JWT_AUDIENCE,
            issuer=JWT_ISSUER,
        )
        if payload.get("token_type") != "reset":
            return False

        username = payload.get("sub")
        if not username:
            return False

        hashed_pw = get_password_hash(new_password)
        conn = _get_db_connection()
        if not conn:
            return False

        cursor = conn.cursor()
        cursor.execute(
            "UPDATE users SET hashed_password = %s WHERE username = %s",
            (hashed_pw, username),
        )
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
    access_token = create_access_token(subject=user.username, scopes=user.scopes)
    refresh_token = create_refresh_token(subject=user.username, scopes=user.scopes)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
