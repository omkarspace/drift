"""
Supabase User Sync Utility
Keeps local database in sync with Supabase Auth users
"""

import os
import logging
import uuid
from typing import Optional, Dict, Any

from app.database import get_db_connection

logger = logging.getLogger(__name__)

try:
    from psycopg2.extras import RealDictCursor

    HAS_REALDICT = True
except ImportError:
    HAS_REALDICT = False


class UserSyncManager:
    """
    Manages synchronization between Supabase Auth users and local database.
    """

    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "")
        self.supabase_service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

    async def sync_user_on_login(
        self, supabase_user_id: str, email: Optional[str] = None
    ) -> Dict[str, Any]:
        logger.info(f"Syncing user on login: {supabase_user_id}")
        local_user = await self._find_local_user(supabase_user_id)

        if local_user:
            local_user = await self._update_local_user(supabase_user_id, email)
            logger.info(f"Updated existing local user: {local_user.get('id')}")
        else:
            local_user = await self._create_local_user(supabase_user_id, email)
            logger.info(f"Created new local user: {local_user.get('id')}")

        return local_user

    async def _find_local_user(self, supabase_user_id: str) -> Optional[Dict[str, Any]]:
        conn = get_db_connection()
        if not conn:
            return None
        try:
            cursor = (
                conn.cursor(cursor_factory=RealDictCursor)
                if HAS_REALDICT
                else conn.cursor()
            )
            cursor.execute(
                "SELECT * FROM users WHERE supabase_id = %s AND is_active = TRUE",
                (supabase_user_id,),
            )
            row = cursor.fetchone()
            cursor.close()
            conn.close()
            if row and HAS_REALDICT:
                return dict(row)
            elif row:
                columns = [desc[0] for desc in cursor.description]
                return dict(zip(columns, row))
            return None
        except Exception as e:
            logger.error(f"Failed to find local user: {e}")
            if conn:
                conn.close()
            return None

    async def _create_local_user(
        self, supabase_user_id: str, email: Optional[str]
    ) -> Dict[str, Any]:
        conn = get_db_connection()
        if not conn:
            raise RuntimeError("Database unavailable")
        try:
            cursor = conn.cursor()
            tenant_id = str(uuid.uuid4())
            username = email.split("@")[0] if email else f"user_{supabase_user_id[:8]}"

            cursor.execute(
                """
                INSERT INTO users 
                (tenant_id, supabase_id, email, username, is_active, is_admin, created_at)
                VALUES (%s, %s, %s, %s, TRUE, FALSE, NOW())
                RETURNING id, username, email, created_at, tenant_id
                """,
                (tenant_id, supabase_user_id, email, username),
            )
            row = cursor.fetchone()
            conn.commit()
            cursor.close()
            conn.close()

            if row:
                return {
                    "id": row[0],
                    "username": row[1],
                    "email": row[2],
                    "created_at": (
                        row[3].isoformat()
                        if hasattr(row[3], "isoformat")
                        else str(row[3])
                    ),
                    "tenant_id": row[4] if len(row) > 4 else tenant_id,
                    "supabase_id": supabase_user_id,
                    "is_active": True,
                    "is_admin": False,
                }
            raise RuntimeError("User creation failed")
        except Exception as e:
            logger.error(f"Failed to create local user: {e}")
            if conn:
                conn.close()
            raise

    async def _update_local_user(
        self, supabase_user_id: str, email: Optional[str]
    ) -> Dict[str, Any]:
        conn = get_db_connection()
        if not conn:
            raise RuntimeError("Database unavailable")
        try:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE users SET email = %s, updated_at = NOW() WHERE supabase_id = %s",
                (email, supabase_user_id),
            )
            conn.commit()

            cursor.execute(
                "SELECT id, username, email, created_at, tenant_id FROM users WHERE supabase_id = %s",
                (supabase_user_id,),
            )
            row = cursor.fetchone()
            cursor.close()
            conn.close()

            if row:
                return {
                    "id": row[0],
                    "username": row[1],
                    "email": row[2],
                    "created_at": (
                        row[3].isoformat()
                        if hasattr(row[3], "isoformat")
                        else str(row[3])
                    ),
                    "tenant_id": row[4] if len(row) > 4 else None,
                    "supabase_id": supabase_user_id,
                }
            raise RuntimeError("User not found after update")
        except Exception as e:
            logger.error(f"Failed to update local user: {e}")
            if conn:
                conn.close()
            raise

    async def handle_user_deleted(self, supabase_user_id: str) -> None:
        logger.info(f"Handling user deletion: {supabase_user_id}")
        conn = get_db_connection()
        if not conn:
            logger.error("Cannot handle user deletion: DB unavailable")
            return
        try:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE users SET is_active = FALSE, updated_at = NOW() WHERE supabase_id = %s",
                (supabase_user_id,),
            )
            conn.commit()
            cursor.close()
            conn.close()
            logger.info(
                f"Disabled local user for deleted Supabase user: {supabase_user_id}"
            )
        except Exception as e:
            logger.error(f"Failed to handle user deletion: {e}")
            if conn:
                conn.close()

    async def get_local_user_by_supabase_id(
        self, supabase_user_id: str
    ) -> Optional[Dict[str, Any]]:
        return await self._find_local_user(supabase_user_id)

    async def map_supabase_user_to_local(self, supabase_user_id: str) -> Optional[int]:
        user = await self.get_local_user_by_supabase_id(supabase_user_id)
        if user:
            return int(user.get("id", 0))
        return None


user_sync_manager = UserSyncManager()


async def sync_user_on_login(
    supabase_user_id: str, email: Optional[str] = None
) -> Dict[str, Any]:
    return await user_sync_manager.sync_user_on_login(supabase_user_id, email)


async def handle_user_deleted(supabase_user_id: str) -> None:
    await user_sync_manager.handle_user_deleted(supabase_user_id)


async def get_local_user_id(supabase_user_id: str) -> Optional[int]:
    return await user_sync_manager.map_supabase_user_to_local(supabase_user_id)
