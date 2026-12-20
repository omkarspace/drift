"""
Database connection and session management (SQLAlchemy 2.0).

Reads all connection parameters from app.core.config.get_settings() and
automatically applies PostgreSQL Row-Level Security (RLS) inside each open
transaction without premature commits.
"""

from __future__ import annotations

import logging
from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import QueuePool

from app.core.config import get_settings
from app.database import bypass_rls, current_tenant_id
from .models import Base

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Database manager with connection pooling, RLS scoping, and session management."""

    _engine = None
    _session_factory = None

    @classmethod
    def get_engine(cls):
        """Get or create SQLAlchemy engine."""
        if cls._engine is None:
            db_cfg = get_settings().database
            engine_kwargs = {
                "echo": db_cfg.echo_sql,
                "pool_pre_ping": True,
            }
            if not db_cfg.url.startswith("sqlite"):
                engine_kwargs.update(
                    {
                        "poolclass": QueuePool,
                        "pool_size": db_cfg.pool_size,
                        "max_overflow": db_cfg.max_overflow,
                        "pool_timeout": db_cfg.pool_timeout,
                        "pool_recycle": db_cfg.pool_recycle,
                    }
                )

            cls._engine = create_engine(db_cfg.url, **engine_kwargs)

            if db_cfg.url.startswith("postgresql"):
                @event.listens_for(cls._engine, "connect")
                def _enable_uuid_extension(dbapi_connection, _connection_record):
                    cursor = dbapi_connection.cursor()
                    try:
                        cursor.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')
                    except Exception:
                        pass
                    finally:
                        cursor.close()

            logger.info(
                "Database engine created (url=%s)",
                cls._engine.url.render_as_string(hide_password=True),
            )

        return cls._engine

    @classmethod
    def get_session_factory(cls):
        """Get or create SQLAlchemy session factory."""
        if cls._session_factory is None:
            cls._session_factory = sessionmaker(
                bind=cls.get_engine(),
                autocommit=False,
                autoflush=False,
                expire_on_commit=False,
            )
        return cls._session_factory

    @classmethod
    @contextmanager
    def get_session(cls) -> Generator[Session, None, None]:
        """Context manager for transactional database sessions with PostgreSQL RLS."""
        session = cls.get_session_factory()()
        try:
            db_url = get_settings().database.url
            if db_url.startswith("postgresql"):
                if bypass_rls.get():
                    session.execute(text("SET LOCAL app.bypass_rls = 'on'"))
                else:
                    session.execute(text("SET LOCAL app.bypass_rls = 'off'"))
                    tenant_id = current_tenant_id.get()
                    if tenant_id:
                        session.execute(
                            text("SET LOCAL app.current_tenant = :tid"),
                            {"tid": str(tenant_id)},
                        )
            yield session
            session.commit()
        except SQLAlchemyError as exc:
            session.rollback()
            logger.error("Database session error: %s", exc)
            raise
        finally:
            session.close()

    @classmethod
    def create_tables(cls) -> None:
        """Create all tables defined on Base metadata."""
        Base.metadata.create_all(bind=cls.get_engine())
        logger.info("Database tables created")

    @classmethod
    def drop_tables(cls) -> None:
        """Drop all tables (testing/dev only)."""
        Base.metadata.drop_all(bind=cls.get_engine())
        logger.warning("Database tables dropped")

    @classmethod
    def check_connection(cls) -> bool:
        """Verify database connectivity."""
        try:
            with cls.get_engine().connect() as conn:
                conn.execute(text("SELECT 1"))
            return True
        except Exception as exc:
            logger.error("Database connection check failed: %s", exc)
            return False


def get_db_connection():
    """Return a raw SQLAlchemy connection if the database is reachable."""
    if not DatabaseManager.check_connection():
        return None
    return DatabaseManager.get_engine().connect()


engine = DatabaseManager.get_engine
SessionLocal = DatabaseManager.get_session_factory
