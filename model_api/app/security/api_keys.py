"""
API key management backed by PostgreSQL with in-memory fallback.
"""

import hashlib
import secrets
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from enum import Enum

from pydantic import BaseModel, Field

from app.security.config import API_KEY_PREFIX, API_KEY_LENGTH, _get_db_connection
from app.database import current_tenant_id

logger = logging.getLogger(__name__)


class APIKeyStatus(str, Enum):
    ACTIVE = "active"
    REVOKED = "revoked"
    EXPIRED = "expired"


class APIKeyCreate(BaseModel):
    name: str = Field(..., description="Human-readable name for the API key")
    scopes: List[str] = Field(
        default=["predict"], description="Permissions for this key"
    )
    rate_limit: int = Field(default=1000, description="Requests per hour")
    expires_in_days: Optional[int] = Field(
        default=None, description="Days until expiration"
    )


class APIKeyResponse(BaseModel):
    id: str
    name: str
    tenant_id: Optional[str] = None
    key_prefix: str
    scopes: List[str]
    rate_limit: int
    status: APIKeyStatus
    created_at: datetime
    expires_at: Optional[datetime]
    last_used_at: Optional[datetime]


class APIKeyCreateResponse(APIKeyResponse):
    api_key: str


class APIKeyManager:
    def __init__(self):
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

    def create_key(
        self,
        name: str,
        scopes: List[str],
        rate_limit: int,
        expires_in_days: Optional[int] = None,
    ) -> APIKeyCreateResponse:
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
                tenant_id = (
                    current_tenant_id.get() or "00000000-0000-0000-0000-000000000000"
                )
                cursor.execute(
                    """
                    INSERT INTO api_keys (tenant_id, key_id, key_hash, key_prefix, name, user_id, scopes, rate_limit, is_active, expires_at, created_at)
                    VALUES (%s, %s, %s, %s, %s, 1, %s, %s, TRUE, %s, %s)
                """,
                    (
                        tenant_id,
                        key_id,
                        key_hash,
                        key_prefix,
                        name,
                        scopes_str,
                        rate_limit,
                        expires_at,
                        now,
                    ),
                )
                conn.commit()
                cursor.close()
                conn.close()
                logger.info(
                    "api_key_created: name=%s key_id=%s storage=postgres", name, key_id
                )
            except Exception as e:
                logger.error("api_key_create_db_failed: %s — falling back to memory", e)
                if conn:
                    conn.close()
                self._store_fallback(
                    key_id,
                    name,
                    api_key,
                    key_hash,
                    key_prefix,
                    scopes,
                    rate_limit,
                    now,
                    expires_at,
                )
        else:
            self._store_fallback(
                key_id,
                name,
                api_key,
                key_hash,
                key_prefix,
                scopes,
                rate_limit,
                now,
                expires_at,
            )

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
            api_key=api_key,
        )

    def _store_fallback(
        self,
        key_id,
        name,
        api_key,
        key_hash,
        key_prefix,
        scopes,
        rate_limit,
        now,
        expires_at,
    ):
        self._fallback_keys[key_id] = {
            "id": key_id,
            "name": name,
            "api_key": api_key,
            "key_hash": key_hash,
            "key_prefix": key_prefix,
            "scopes": scopes,
            "rate_limit": rate_limit,
            "status": APIKeyStatus.ACTIVE.value,
            "created_at": now,
            "expires_at": expires_at,
            "last_used_at": None,
            "usage_count": 0,
        }
        logger.info("api_key_created: name=%s key_id=%s storage=memory", name, key_id)

    def verify_key(self, api_key: str) -> Optional[APIKeyResponse]:
        if not api_key.startswith(API_KEY_PREFIX):
            return None

        key_hash = hashlib.sha256(api_key.encode()).hexdigest()

        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    SELECT key_id, name, key_prefix, scopes, rate_limit, is_active, 
                           expires_at, created_at, last_used_at, tenant_id
                    FROM api_keys WHERE key_hash = %s
                """,
                    (key_hash,),
                )
                row = cursor.fetchone()

                if row:
                    (
                        kid,
                        name,
                        prefix,
                        scopes_str,
                        rlimit,
                        active,
                        exp_at,
                        created,
                        last_used,
                        tenant_id,
                    ) = row

                    if not active:
                        cursor.close()
                        conn.close()
                        return None

                    if exp_at and exp_at < datetime.utcnow():
                        cursor.execute(
                            "UPDATE api_keys SET is_active = FALSE WHERE key_id = %s",
                            (kid,),
                        )
                        conn.commit()
                        cursor.close()
                        conn.close()
                        return None

                    cursor.execute(
                        """
                        UPDATE api_keys SET last_used_at = %s, usage_count = usage_count + 1 
                        WHERE key_id = %s
                    """,
                        (datetime.utcnow(), kid),
                    )
                    conn.commit()
                    cursor.close()
                    conn.close()

                    scopes = scopes_str.split(",") if scopes_str else ["predict"]
                    return APIKeyResponse(
                        id=kid,
                        tenant_id=str(tenant_id),
                        name=name,
                        key_prefix=prefix,
                        scopes=scopes,
                        rate_limit=rlimit,
                        status=APIKeyStatus.ACTIVE,
                        created_at=created,
                        expires_at=exp_at,
                        last_used_at=last_used,
                    )

                cursor.close()
                conn.close()
            except Exception as e:
                logger.warning("api_key_verify_db_failed: %s", e)
                if conn:
                    conn.close()

        for kid, key_data in self._fallback_keys.items():
            if key_data["key_hash"] == key_hash:
                if key_data["status"] != APIKeyStatus.ACTIVE.value:
                    return None
                if (
                    key_data["expires_at"]
                    and key_data["expires_at"] < datetime.utcnow()
                ):
                    key_data["status"] = APIKeyStatus.EXPIRED.value
                    return None
                key_data["last_used_at"] = datetime.utcnow()
                key_data["usage_count"] += 1
                return APIKeyResponse(
                    id=kid,
                    name=key_data["name"],
                    key_prefix=key_data["key_prefix"],
                    scopes=key_data["scopes"],
                    rate_limit=key_data["rate_limit"],
                    status=APIKeyStatus(key_data["status"]),
                    created_at=key_data["created_at"],
                    expires_at=key_data["expires_at"],
                    last_used_at=key_data["last_used_at"],
                )

        return None

    def revoke_key(self, key_id: str) -> bool:
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute(
                    "UPDATE api_keys SET is_active = FALSE WHERE key_id = %s", (key_id,)
                )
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

        if key_id in self._fallback_keys:
            self._fallback_keys[key_id]["status"] = APIKeyStatus.REVOKED.value
            logger.info("api_key_revoked: key_id=%s storage=memory", key_id)
            return True
        return False

    def list_keys(self) -> List[APIKeyResponse]:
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
                    (
                        kid,
                        name,
                        prefix,
                        scopes_str,
                        rlimit,
                        active,
                        exp_at,
                        created,
                        last_used,
                        tenant_id,
                    ) = row
                    scopes = scopes_str.split(",") if scopes_str else ["predict"]

                    if not active:
                        key_status = APIKeyStatus.REVOKED
                    elif exp_at and exp_at < datetime.utcnow():
                        key_status = APIKeyStatus.EXPIRED
                    else:
                        key_status = APIKeyStatus.ACTIVE

                    result.append(
                        APIKeyResponse(
                            id=kid,
                            name=name,
                            key_prefix=prefix,
                            tenant_id=str(tenant_id),
                            scopes=scopes,
                            rate_limit=rlimit,
                            status=key_status,
                            created_at=created,
                            expires_at=exp_at,
                            last_used_at=last_used,
                        )
                    )
                return result
            except Exception as e:
                logger.warning("api_key_list_db_failed: %s", e)
                if conn:
                    conn.close()

        for kid, key_data in self._fallback_keys.items():
            result.append(
                APIKeyResponse(
                    id=kid,
                    name=key_data["name"],
                    key_prefix=key_data["key_prefix"],
                    scopes=key_data["scopes"],
                    rate_limit=key_data["rate_limit"],
                    status=APIKeyStatus(key_data["status"]),
                    created_at=key_data["created_at"],
                    expires_at=key_data["expires_at"],
                    last_used_at=key_data["last_used_at"],
                )
            )
        return result

    def get_key(self, key_id: str) -> Optional[APIKeyResponse]:
        conn = _get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    SELECT key_id, name, key_prefix, scopes, rate_limit, is_active, 
                           expires_at, created_at, last_used_at, tenant_id
                    FROM api_keys WHERE key_id = %s
                """,
                    (key_id,),
                )
                row = cursor.fetchone()
                cursor.close()
                conn.close()

                if row:
                    (
                        kid,
                        name,
                        prefix,
                        scopes_str,
                        rlimit,
                        active,
                        exp_at,
                        created,
                        last_used,
                        tenant_id,
                    ) = row
                    scopes = scopes_str.split(",") if scopes_str else ["predict"]

                    if not active:
                        key_status = APIKeyStatus.REVOKED
                    elif exp_at and exp_at < datetime.utcnow():
                        key_status = APIKeyStatus.EXPIRED
                    else:
                        key_status = APIKeyStatus.ACTIVE

                    return APIKeyResponse(
                        id=kid,
                        name=name,
                        key_prefix=prefix,
                        tenant_id=str(tenant_id),
                        scopes=scopes,
                        rate_limit=rlimit,
                        status=key_status,
                        created_at=created,
                        expires_at=exp_at,
                        last_used_at=last_used,
                    )
            except Exception as e:
                logger.warning("api_key_get_db_failed: %s", e)
                if conn:
                    conn.close()

        if key_id in self._fallback_keys:
            key_data = self._fallback_keys[key_id]
            return APIKeyResponse(
                id=key_id,
                name=key_data["name"],
                key_prefix=key_data["key_prefix"],
                scopes=key_data["scopes"],
                rate_limit=key_data["rate_limit"],
                status=APIKeyStatus(key_data["status"]),
                created_at=key_data["created_at"],
                expires_at=key_data["expires_at"],
                last_used_at=key_data["last_used_at"],
            )
        return None


api_key_manager = APIKeyManager()
