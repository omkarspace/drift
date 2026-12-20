"""
Database Package
Exports database models, connection, and cache utilities
"""

from .models import (
    Base,
    User,
    APIKey,
    Reflection,
    ModelVersion,
    Workspace,
    WorkspaceMember,
    WorkspaceInvite,
    SliceMetric,
    MonitoringMetric,
    Alert,
    AlertRule,
    AuditLog,
    ABExperiment,
)

from app.core.config import DatabaseSettings as DatabaseConfig

from .database import (
    DatabaseManager,
    get_db_connection,
    engine,
    SessionLocal,
)

from .cache import (
    CacheConfig,
    RedisCache,
    CacheKeys,
    cached,
    get_redis_client,
)

__all__ = [
    # Models
    "Base",
    "User",
    "APIKey",
    "Reflection",
    "ModelVersion",
    "Workspace",
    "WorkspaceMember",
    "WorkspaceInvite",
    "SliceMetric",
    "MonitoringMetric",
    "Alert",
    "AlertRule",
    "AuditLog",
    "ABExperiment",
    # Database
    "DatabaseConfig",
    "DatabaseManager",
    "get_db_connection",
    "engine",
    "SessionLocal",
    # Cache
    "CacheConfig",
    "RedisCache",
    "CacheKeys",
    "cached",
    "get_redis_client",
]
