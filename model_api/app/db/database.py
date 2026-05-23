"""
Database Connection and Session Management
SQLAlchemy with connection pooling
"""

import os
import logging
from contextlib import contextmanager
from typing import Generator, Optional

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import QueuePool
from sqlalchemy.exc import SQLAlchemyError

from .models import Base

logger = logging.getLogger(__name__)


class DatabaseConfig:
    """Database configuration"""
    
    # Get database URL from environment
    DATABASE_URL = os.environ.get(
        "DATABASE_URL", 
        "postgresql://postgres:postgres@localhost:5432/mlmonitoring"
    )
    
    # Connection pool settings
    POOL_SIZE = int(os.environ.get("DB_POOL_SIZE", "5"))
    POOL_MAX_OVERFLOW = int(os.environ.get("DB_POOL_MAX_OVERFLOW", "10"))
    POOL_TIMEOUT = int(os.environ.get("DB_POOL_TIMEOUT", "30"))
    POOL_RECYCLE = int(os.environ.get("DB_POOL_RECYCLE", "3600"))
    
    # Echo SQL for debugging
    ECHO_SQL = os.environ.get("DB_ECHO_SQL", "false").lower() == "true"


class DatabaseManager:
    """
    Database manager with connection pooling and session management.
    """
    
    _engine = None
    _session_factory = None
    
    @classmethod
    def get_engine(cls):
        """Get or create database engine"""
        if cls._engine is None:
            cls._engine = create_engine(
                DatabaseConfig.DATABASE_URL,
                poolclass=QueuePool,
                pool_size=DatabaseConfig.POOL_SIZE,
                max_overflow=DatabaseConfig.POOL_MAX_OVERFLOW,
                pool_timeout=DatabaseConfig.POOL_TIMEOUT,
                pool_recycle=DatabaseConfig.POOL_RECYCLE,
                echo=DatabaseConfig.ECHO_SQL,
                # PostgreSQL-specific settings
                pool_pre_ping=True,  # Verify connections before use
            )
            
            # Enable UUID extension
            @event.listens_for(cls._engine, "connect")
            def set_uuid_extension(dbapi_connection, connection_record):
                cursor = dbapi_connection.cursor()
                try:
                    cursor.execute("CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"")
                finally:
                    cursor.close()
            
            logger.info(
                "database_engine_created",
                url=cls._engine.url.render_as_string(hide_password=True),
                pool_size=DatabaseConfig.POOL_SIZE
            )
        
        return cls._engine
    
    @classmethod
    def get_session_factory(cls):
        """Get or create session factory"""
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
        """
        Context manager for database sessions.
        Automatically handles commit/rollback.
        """
        session = cls.get_session_factory()()
        try:
            yield session
            session.commit()
        except SQLAlchemyError as e:
            session.rollback()
            logger.error("database_session_error", error=str(e))
            raise
        finally:
            session.close()
    
    @classmethod
    def create_tables(cls):
        """Create all tables"""
        engine = cls.get_engine()
        Base.metadata.create_all(bind=engine)
        logger.info("database_tables_created")
    
    @classmethod
    def drop_tables(cls):
        """Drop all tables (use with caution!)"""
        engine = cls.get_engine()
        Base.metadata.drop_all(bind=engine)
        logger.warning("database_tables_dropped")
    
    @classmethod
    def check_connection(cls) -> bool:
        """Check if database connection is working"""
        try:
            engine = cls.get_engine()
            with engine.connect() as conn:
                conn.execute("SELECT 1")
            return True
        except Exception as e:
            logger.error("database_connection_failed", error=str(e))
            return False


# Legacy compatibility - keep same interface as before
def get_db_connection():
    """Legacy function for backward compatibility"""
    if not DatabaseManager.check_connection():
        return None
    return DatabaseManager.get_engine().connect()


# Export for convenience
engine = DatabaseManager.get_engine
SessionLocal = DatabaseManager.get_session_factory
