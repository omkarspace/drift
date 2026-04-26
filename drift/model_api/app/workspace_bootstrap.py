import uuid
import logging
from typing import Optional

from fastapi import HTTPException

from app.config import POSTGRES_AVAILABLE
from app.database import get_db_connection

logger = logging.getLogger(__name__)

def bootstrap_workspace_for_user(user_id, workspace_name: Optional[str] = None) -> Optional[str]:
    """Bootstrap a new workspace for a given user.
    Returns the new workspace_id or None if not available.
    """
    if not POSTGRES_AVAILABLE:
        logger.warning("Workspace bootstrap skipped: Postgres not available")
        return None

    conn = get_db_connection()
    if not conn:
        logger.error("Workspace bootstrap failed: DB connection unavailable")
        raise HTTPException(status_code=500, detail="Database connection failed during workspace bootstrap")

    try:
        ws_id = str(uuid.uuid4())
        name = workspace_name or f"Workspace for user {user_id}"
        cur = conn.cursor()
        cur.execute("INSERT INTO workspaces (id, name) VALUES (%s, %s) RETURNING id;", (ws_id, name))
        returned = cur.fetchone()
        if not returned:
            raise Exception("Failed to create workspace")
        created_id = str(returned[0])
        # Bootstrap membership as admin for the user
        cur.execute("INSERT INTO memberships (user_id, workspace_id, role) VALUES (%s, %s, %s);", (user_id, created_id, 'admin'))
        conn.commit()
        cur.close()
        conn.close()
        logger.info("Workspace bootstrap success: workspace_id=%s user_id=%s", created_id, user_id)
        return created_id
    except Exception as e:
        try:
            conn.rollback()
        except Exception:
            pass
        if conn:
            conn.close()
        logger.error("Workspace bootstrap error: %s", e)
        raise
