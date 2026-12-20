"""
Pooled PostgreSQL connection helpers with airtight multi-tenant RLS scoping.

Replaces unpooled per-request psycopg2.connect() calls and fixes the critical
transaction bug where `SET LOCAL ...; COMMIT;` previously cleared RLS context
before caller queries ran.
"""

from __future__ import annotations

import contextvars
import json
import logging
import threading
from contextlib import contextmanager
from typing import Any, Dict, Generator, Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# Per-request tenant isolation contextvars (automatically scoped per asyncio task)
current_tenant_id: contextvars.ContextVar[Optional[str]] = contextvars.ContextVar(
    "current_tenant_id", default=None
)
bypass_rls: contextvars.ContextVar[bool] = contextvars.ContextVar(
    "bypass_rls", default=False
)

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
    from psycopg2.pool import ThreadedConnectionPool
except ImportError:
    psycopg2 = None  # type: ignore[assignment]
    RealDictCursor = None  # type: ignore[assignment]
    ThreadedConnectionPool = None  # type: ignore[assignment]


_pool_lock = threading.Lock()
_connection_pool: Any = None


def _get_pool():
    """Lazily initialize a thread-safe psycopg2 connection pool."""
    global _connection_pool
    if _connection_pool is not None:
        return _connection_pool
    if psycopg2 is None or ThreadedConnectionPool is None:
        return None

    with _pool_lock:
        if _connection_pool is None:
            db_cfg = get_settings().database
            try:
                _connection_pool = ThreadedConnectionPool(
                    minconn=1,
                    maxconn=max(db_cfg.pool_size, 5),
                    dsn=db_cfg.url,
                )
                logger.info(
                    "Initialized psycopg2 ThreadedConnectionPool (maxconn=%d)",
                    max(db_cfg.pool_size, 5),
                )
            except Exception as exc:
                logger.warning("Failed to initialize psycopg2 pool: %s", exc)
                return None
    return _connection_pool


def _apply_rls_in_transaction(conn: Any) -> None:
    """
    Apply PostgreSQL Row-Level Security GUC settings inside the ACTIVE transaction.

    IMPORTANT: Never call conn.commit() here — `SET LOCAL` is scoped to the current
    transaction and would be wiped immediately if committed prematurely.
    """
    with conn.cursor() as cur:
        if bypass_rls.get():
            cur.execute("SET LOCAL app.bypass_rls = 'on'")
        else:
            cur.execute("SET LOCAL app.bypass_rls = 'off'")
            tenant_id = current_tenant_id.get()
            if tenant_id:
                cur.execute("SET LOCAL app.current_tenant = %s", (str(tenant_id),))
            else:
                cur.execute("RESET app.current_tenant")


class _PooledConnectionProxy:
    """Wraps a pooled psycopg2 connection so `.close()` returns it to the pool."""

    def __init__(self, conn: Any, pool: Any) -> None:
        self._conn = conn
        self._pool = pool
        self._released = False

    def __getattr__(self, name: str) -> Any:
        return getattr(self._conn, name)

    def close(self) -> None:
        if not self._released:
            self._released = True
            try:
                if not self._conn.closed:
                    self._conn.rollback()
            except Exception:
                pass
            try:
                self._pool.putconn(self._conn)
            except Exception as exc:
                logger.warning("Failed to return connection to pool: %s", exc)

    def __enter__(self) -> "_PooledConnectionProxy":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        if exc_type is not None:
            try:
                self._conn.rollback()
            except Exception:
                pass
        self.close()


def get_db_connection():
    """
    Acquire a pooled database connection with RLS applied inside an open transaction.

    Callers should call `conn.commit()` when done writing and `conn.close()` to
    return the connection cleanly to the pool.
    """
    pool = _get_pool()
    if pool is None:
        return None
    try:
        conn = pool.getconn()
        conn.autocommit = False
        _apply_rls_in_transaction(conn)
        return _PooledConnectionProxy(conn, pool)
    except Exception as exc:
        logger.warning("database_connection_failed: %s", exc)
        return None


@contextmanager
def db_transaction() -> Generator[Any, None, None]:
    """Context manager yielding a pooled connection with automatic commit/rollback and RLS."""
    conn = get_db_connection()
    if conn is None:
        raise RuntimeError("Database connection unavailable")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def save_reflection_to_db(record: Dict[str, Any]) -> bool:
    """
    Save a schema-agnostic prediction event (or legacy reflection) to PostgreSQL.
    Synchronous so callers on FastAPI run it in a worker thread / background task.
    """
    tenant_id = record.get("tenant_id") or current_tenant_id.get()
    if not tenant_id and not bypass_rls.get():
        logger.error("Cannot insert prediction event without a tenant_id in context.")
        return False

    conn = get_db_connection()
    if not conn:
        return False

    payload = {
        "tenant_id": str(tenant_id or "default"),
        "event_id": str(record.get("event_id") or record.get("prediction_id") or ""),
        "model_id": str(record.get("model_id") or "default"),
        "features": json.dumps(record.get("features") or {}),
        "prediction": json.dumps(record.get("prediction")),
        "actual": json.dumps(record.get("actual")) if record.get("actual") is not None else None,
        "latency_ms": record.get("latency_ms"),
        "metadata": json.dumps(record.get("metadata") or {}),
    }

    try:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO prediction_events
                    (tenant_id, event_id, model_id, features, prediction, actual, latency_ms, metadata)
                VALUES
                    (%(tenant_id)s, %(event_id)s, %(model_id)s, %(features)s::jsonb,
                     %(prediction)s::jsonb, %(actual)s::jsonb, %(latency_ms)s, %(metadata)s::jsonb)
                ON CONFLICT DO NOTHING
                """,
                payload,
            )
        conn.commit()
        return True
    except Exception as exc:
        logger.warning("database_insert_failed: %s", exc)
        try:
            conn.rollback()
        except Exception:
            pass
        return False
    finally:
        conn.close()


def get_reflection_from_db(reflection_id: str) -> Optional[Dict[str, Any]]:
    """Fetch a prediction event by event_id with RLS enforcement."""
    conn = get_db_connection()
    if not conn:
        return None

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(
                "SELECT * FROM prediction_events WHERE event_id = %s",
                (reflection_id,),
            )
            result = cursor.fetchone()
            return dict(result) if result else None
    except Exception as exc:
        logger.warning("database_select_failed: %s", exc)
        return None
    finally:
        conn.close()
