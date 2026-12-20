"""
User models, authentication, registration, and password reset.

Supports both PostgreSQL and SQLite via SQLAlchemy (`DatabaseManager`),
so self-hosted JWT authentication works identically with Docker/Postgres
and local SQLite development.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from jose import JWTError, jwt
from pydantic import BaseModel

from app.security.auth import (
    create_access_token,
    create_refresh_token,
    get_password_hash,
    verify_password,
)
from app.security.config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    ALGORITHM,
    JWT_AUDIENCE,
    JWT_ISSUER,
    SECRET_KEY,
    _get_db_connection,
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


def _get_sqlalchemy_db():
    try:
        from app.db.database import DatabaseManager
        from app.db.models import User as UserORM

        return DatabaseManager, UserORM
    except Exception as exc:
        logger.warning("SQLAlchemy user store unavailable: %s", exc)
        return None


def _get_user_from_db(username: str) -> Optional[Dict[str, Any]]:
    sa = _get_sqlalchemy_db()
    if sa is not None:
        DatabaseManager, UserORM = sa
        try:
            with DatabaseManager.get_session() as session:
                row = session.query(UserORM).filter(UserORM.username == username).first()
                if row:
                    scopes = ["predict", "metrics", "feedback"]
                    if row.is_admin:
                        scopes.append("admin")
                    return {
                        "username": row.username,
                        "email": row.email,
                        "hashed_password": row.hashed_password,
                        "full_name": row.full_name,
                        "disabled": not bool(row.is_active),
                        "scopes": scopes,
                        "tenant_id": str(getattr(row, "tenant_id", None) or "default"),
                    }
                return None
        except Exception as exc:
            logger.warning("SQLAlchemy user lookup failed (%s); trying psycopg2 fallback.", exc)

    conn = _get_db_connection()
    if not conn:
        return None

    try:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                SELECT username, email, hashed_password, full_name, is_active, is_admin, tenant_id
                FROM users WHERE username = %s
                """,
                (username,),
            )
            row = cursor.fetchone()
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
    except Exception as exc:
        logger.warning("user_db_lookup_failed: %s", exc)
    finally:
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
    sa = _get_sqlalchemy_db()
    if sa is not None:
        DatabaseManager, UserORM = sa
        try:
            with DatabaseManager.get_session() as session:
                row = session.query(UserORM).filter(UserORM.username == username).first()
                if not row:
                    return False
                row.is_active = False
                return True
        except Exception as exc:
            logger.warning("SQLAlchemy soft_delete_account failed: %s", exc)

    conn = _get_db_connection()
    if not conn:
        return False

    try:
        with conn.cursor() as cursor:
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
        return success
    except Exception as exc:
        logger.error("soft_delete_account_failed: %s", exc)
        return False
    finally:
        conn.close()


def register_user(req: SignupRequest) -> Optional[User]:
    from fastapi import HTTPException

    if _get_user_from_db(req.username):
        raise HTTPException(status_code=400, detail="Username already registered")

    hashed_pw = get_password_hash(req.password)
    email = req.email or f"{req.username}@darpan.local"

    sa = _get_sqlalchemy_db()
    if sa is not None:
        DatabaseManager, UserORM = sa
        try:
            DatabaseManager.create_tables()
            with DatabaseManager.get_session() as session:
                existing_email = (
                    session.query(UserORM).filter(UserORM.email == email).first()
                )
                if existing_email:
                    raise HTTPException(status_code=400, detail="Email already registered")
                record = UserORM(
                    username=req.username,
                    email=email,
                    hashed_password=hashed_pw,
                    full_name=req.full_name,
                    is_active=True,
                    is_admin=False,
                )
                session.add(record)
                session.flush()
                return User(
                    username=record.username,
                    tenant_id=req.tenant_id or "default",
                    email=record.email,
                    full_name=record.full_name,
                    disabled=False,
                    scopes=["predict", "metrics", "feedback"],
                )
        except HTTPException:
            raise
        except Exception as exc:
            logger.warning("SQLAlchemy register_user failed (%s); trying psycopg2.", exc)

    conn = _get_db_connection()
    if not conn:
        raise HTTPException(
            status_code=503, detail="Database is unavailable. Cannot register user."
        )

    try:
        tenant_id = req.tenant_id or "00000000-0000-0000-0000-000000000000"
        with conn.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO users (username, email, hashed_password, full_name, tenant_id, is_active, is_admin)
                VALUES (%s, %s, %s, %s, %s, TRUE, FALSE)
                RETURNING username, email, full_name, tenant_id
                """,
                (req.username, email, hashed_pw, req.full_name, tenant_id),
            )
            row = cursor.fetchone()
        conn.commit()
        if row:
            uname, u_email, full_name, t_id = row
            return User(
                username=uname,
                tenant_id=str(t_id),
                email=u_email,
                full_name=full_name,
                disabled=False,
                scopes=["predict", "metrics", "feedback"],
            )
        return None
    except Exception as exc:
        logger.error("user_registration_failed: %s", exc)
        raise HTTPException(status_code=500, detail="Failed to register user")
    finally:
        conn.close()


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
    username: Optional[str] = None
    sa = _get_sqlalchemy_db()
    if sa is not None:
        DatabaseManager, UserORM = sa
        try:
            with DatabaseManager.get_session() as session:
                row = session.query(UserORM).filter(UserORM.email == email).first()
                if row:
                    username = row.username
        except Exception as exc:
            logger.warning("SQLAlchemy forgot_password lookup failed: %s", exc)

    if username is None:
        conn = _get_db_connection()
        if not conn:
            return False
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT username FROM users WHERE email = %s", (email,))
                row = cursor.fetchone()
                username = row[0] if row else None
        except Exception as exc:
            logger.error("process_forgot_password_failed: %s", exc)
            return False
        finally:
            conn.close()

    if not username:
        return False

    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    payload = {
        "sub": username,
        "exp": expire,
        "token_type": "reset",
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
    }
    reset_token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    logger.info("Password reset token generated for %s", email)
    return bool(reset_token)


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
        sa = _get_sqlalchemy_db()
        if sa is not None:
            DatabaseManager, UserORM = sa
            try:
                with DatabaseManager.get_session() as session:
                    row = session.query(UserORM).filter(UserORM.username == username).first()
                    if row:
                        row.hashed_password = hashed_pw
                        return True
            except Exception as exc:
                logger.warning("SQLAlchemy password reset failed: %s", exc)

        conn = _get_db_connection()
        if not conn:
            return False
        try:
            with conn.cursor() as cursor:
                cursor.execute(
                    "UPDATE users SET hashed_password = %s WHERE username = %s",
                    (hashed_pw, username),
                )
                updated = cursor.rowcount > 0
            conn.commit()
            return updated
        finally:
            conn.close()
    except JWTError:
        return False
    except Exception as exc:
        logger.error("complete_password_reset_failed: %s", exc)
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
