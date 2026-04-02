"""
Database connection and query helpers.
"""

import logging
from typing import Optional, Dict, Any

from app.config import DATABASE_URL, POSTGRES_AVAILABLE

logger = logging.getLogger(__name__)

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    psycopg2 = None


def get_db_connection():
    """Get database connection if available"""
    if not POSTGRES_AVAILABLE:
        return None
    try:
        return psycopg2.connect(DATABASE_URL)
    except Exception as e:
        logger.warning("database_connection_failed: %s", e)
        return None


async def save_prediction_to_db(record: Dict) -> bool:
    """Save prediction to PostgreSQL"""
    if not POSTGRES_AVAILABLE:
        return False

    conn = get_db_connection()
    if not conn:
        return False

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("""
            INSERT INTO predictions 
            (prediction_id, timestamp, sepal_length, sepal_width, 
             petal_length, petal_width, prediction, actual)
            VALUES (%(prediction_id)s, %(timestamp)s, %(sepal_length)s, 
                    %(sepal_width)s, %(petal_length)s, %(petal_width)s, 
                    %(prediction)s, %(actual)s)
        """, record)
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except Exception as e:
        logger.warning("database_insert_failed: %s", e)
        if conn:
            conn.close()
        return False


async def get_prediction_from_db(prediction_id: str) -> Optional[Dict]:
    """Get prediction from PostgreSQL"""
    if not POSTGRES_AVAILABLE:
        return None

    conn = get_db_connection()
    if not conn:
        return None

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("SELECT * FROM predictions WHERE prediction_id = %s", (prediction_id,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return dict(result) if result else None
    except Exception as e:
        logger.warning("database_select_failed: %s", e)
        if conn:
            conn.close()
        return None
