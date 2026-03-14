"""
Database Package
Exports database models, connection, and cache utilities
"""

from .models import (
    Base,
    User,
    APIKey,
    Prediction,
    ModelVersion,
    MonitoringMetric,
    Alert,
    AuditLog,
)

from .database import (
    DatabaseConfig,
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
    "Prediction",
    "ModelVersion",
    "MonitoringMetric",
    "Alert",
    "AuditLog",
    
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
