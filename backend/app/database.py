"""
Database connection and query helpers with Multi-tenant capabilities.
"""

import logging
import contextvars
from typing import Optional, Dict

from app.config import DATABASE_URL, POSTGRES_AVAILABLE

logger = logging.getLogger(__name__)

# Context variables for multitenancy
# These automatically isolate per-request in FastAPI.
current_tenant_id = contextvars.ContextVar("current_tenant_id", default=None)
bypass_rls = contextvars.ContextVar("bypass_rls", default=False)

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    psycopg2 = None


def get_db_connection():
    """Get database connection configured with RLS context."""
    if not POSTGRES_AVAILABLE:
        return None
    try:
        conn = psycopg2.connect(DATABASE_URL)

        # Apply RLS context variables to connection
        with conn.cursor() as cur:
            if bypass_rls.get():
                cur.execute("SET LOCAL app.bypass_rls = 'on'")
            else:
                tenant_id = current_tenant_id.get()
                if tenant_id:
                    # Enforce tenant context
                    cur.execute("SET LOCAL app.current_tenant = %s", (tenant_id,))
            # Commit the session property config
            conn.commit()

        return conn
    except Exception as e:
        logger.warning("database_connection_failed: %s", e)
        return None


async def save_reflection_to_db(record: Dict) -> bool:
    """Save reflection to PostgreSQL (Darpan Mirror)"""
    if not POSTGRES_AVAILABLE:
        return False

    tenant_id = current_tenant_id.get()
    if not tenant_id and not bypass_rls.get():
        logger.error("Cannot insert reflection without a tenant_id set in context.")
        return False

    conn = get_db_connection()
    if not conn:
        return False

    # Force tenant_id into the record if it isn't there already
    if "tenant_id" not in record:
        record["tenant_id"] = tenant_id

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            INSERT INTO reflections 
            (tenant_id, reflection_uuid, created_at, sepal_length, sepal_width, 
             petal_length, petal_width, prediction, actual_class)
            VALUES (%(tenant_id)s, %(prediction_id)s, %(timestamp)s, %(sepal_length)s, 
                    %(sepal_width)s, %(petal_length)s, %(petal_width)s, 
                    %(prediction)s, %(actual)s)
        """,
            record,
        )
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except Exception as e:
        logger.warning("database_insert_failed: %s", e)
        if conn:
            conn.close()
        return False


async def get_reflection_from_db(reflection_id: str) -> Optional[Dict]:
    """Get reflection from PostgreSQL (Darpan Mirror)"""
    if not POSTGRES_AVAILABLE:
        return None

    conn = get_db_connection()
    if not conn:
        return None

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            "SELECT * FROM reflections WHERE reflection_uuid = %s", (reflection_id,)
        )
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return dict(result) if result else None
    except Exception as e:
        logger.warning("database_select_failed: %s", e)
        if conn:
            conn.close()
        return None
