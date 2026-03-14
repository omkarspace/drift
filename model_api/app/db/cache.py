"""
Redis Caching Layer
Production-ready caching with connection pooling and error handling
"""

import os
import json
import logging
from typing import Any, Optional, Callable
from functools import wraps
from datetime import timedelta

import redis
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)


class CacheConfig:
    """Redis cache configuration"""
    
    REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")
    REDIS_PASSWORD = os.environ.get("REDIS_PASSWORD")
    REDIS_DB = int(os.environ.get("REDIS_DB", "0"))
    
    # Connection pool settings
    REDIS_MAX_CONNECTIONS = int(os.environ.get("REDIS_MAX_CONNECTIONS", "50"))
    REDIS_SOCKET_TIMEOUT = int(os.environ.get("REDIS_SOCKET_TIMEOUT", "5"))
    REDIS_SOCKET_CONNECT_TIMEOUT = int(os.environ.get("REDIS_SOCKET_CONNECT_TIMEOUT", "5"))
    
    # Cache TTL defaults (seconds)
    DEFAULT_TTL = int(os.environ.get("CACHE_TTL", "300"))  # 5 minutes
    PREDICTION_TTL = int(os.environ.get("CACHE_PREDICTION_TTL", "60"))  # 1 minute
    METRICS_TTL = int(os.environ.get("CACHE_METRICS_TTL", "60"))  # 1 minute
    USER_TTL = int(os.environ.get("CACHE_USER_TTL", "300"))  # 5 minutes


class RedisCache:
    """
    Production Redis cache client with connection pooling.
    """
    
    _pool = None
    _client = None
    
    @classmethod
    def get_pool(cls):
        """Get or create connection pool"""
        if cls._pool is None:
            cls._pool = redis.ConnectionPool.from_url(
                CacheConfig.REDIS_URL,
                password=CacheConfig.REDIS_PASSWORD,
                db=CacheConfig.REDIS_DB,
                max_connections=CacheConfig.REDIS_MAX_CONNECTIONS,
                socket_timeout=CacheConfig.REDIS_SOCKET_TIMEOUT,
                socket_connect_timeout=CacheConfig.REDIS_SOCKET_CONNECT_TIMEOUT,
                decode_responses=True,
                retry_on_timeout=True,
            )
            logger.info("redis_connection_pool_created", url=cls._get_url_safe())
        return cls._pool
    
    @classmethod
    def _get_url_safe(cls) -> str:
        """Get URL without password for logging"""
        if CacheConfig.REDIS_PASSWORD:
            return CacheConfig.REDIS_URL.replace(CacheConfig.REDIS_PASSWORD, "****")
        return CacheConfig.REDIS_URL
    
    @classmethod
    def get_client(cls) -> redis.Redis:
        """Get Redis client"""
        if cls._client is None:
            cls._client = redis.Redis(connection_pool=cls.get_pool())
        return cls._client
    
    @classmethod
    def ping(cls) -> bool:
        """Check if Redis is available"""
        try:
            client = cls.get_client()
            return client.ping()
        except RedisError as e:
            logger.warning("redis_ping_failed", error=str(e))
            return False
    
    @classmethod
    def get(cls, key: str) -> Optional[Any]:
        """Get value from cache"""
        try:
            client = cls.get_client()
            value = client.get(key)
            if value:
                return json.loads(value)
            return None
        except RedisError as e:
            logger.warning("redis_get_failed", key=key, error=str(e))
            return None
        except json.JSONDecodeError as e:
            logger.warning("redis_json_decode_failed", key=key, error=str(e))
            return None
    
    @classmethod
    def set(cls, key: str, value: Any, ttl: int = None) -> bool:
        """Set value in cache"""
        try:
            ttl = ttl or CacheConfig.DEFAULT_TTL
            client = cls.get_client()
            serialized = json.dumps(value, default=str)
            return client.setex(key, ttl, serialized)
        except RedisError as e:
            logger.warning("redis_set_failed", key=key, error=str(e))
            return False
        except (TypeError, ValueError) as e:
            logger.warning("redis_serialize_failed", key=key, error=str(e))
            return False
    
    @classmethod
    def delete(cls, key: str) -> bool:
        """Delete key from cache"""
        try:
            client = cls.get_client()
            return bool(client.delete(key))
        except RedisError as e:
            logger.warning("redis_delete_failed", key=key, error=str(e))
            return False
    
    @classmethod
    def delete_pattern(cls, pattern: str) -> int:
        """Delete all keys matching pattern"""
        try:
            client = cls.get_client()
            keys = client.keys(pattern)
            if keys:
                return client.delete(*keys)
            return 0
        except RedisError as e:
            logger.warning("redis_delete_pattern_failed", pattern=pattern, error=str(e))
            return 0
    
    @classmethod
    def exists(cls, key: str) -> bool:
        """Check if key exists"""
        try:
            client = cls.get_client()
            return bool(client.exists(key))
        except RedisError as e:
            logger.warning("redis_exists_failed", key=key, error=str(e))
            return False
    
    @classmethod
    def increment(cls, key: str, amount: int = 1) -> Optional[int]:
        """Increment a counter"""
        try:
            client = cls.get_client()
            return client.incrby(key, amount)
        except RedisError as e:
            logger.warning("redis_increment_failed", key=key, error=str(e))
            return None
    
    @classmethod
    def set_expiry(cls, key: str, ttl: int) -> bool:
        """Set expiry on key"""
        try:
            client = cls.get_client()
            return client.expire(key, ttl)
        except RedisError as e:
            logger.warning("redis_set_expiry_failed", key=key, error=str(e))
            return False


# Cache key builders
class CacheKeys:
    """Cache key builders"""
    
    PREDICTION = "prediction:{prediction_id}"
    USER = "user:{user_id}"
    API_KEY = "api_key:{key_id}"
    METRICS = "metrics:{metric_name}"
    MODEL_INFO = "model:info"
    
    @classmethod
    def prediction(cls, prediction_id: str) -> str:
        return cls.PREDICTION.format(prediction_id=prediction_id)
    
    @classmethod
    def user(cls, user_id: int) -> str:
        return cls.USER.format(user_id=user_id)
    
    @classmethod
    def api_key(cls, key_id: str) -> str:
        return cls.API_KEY.format(key_id=key_id)
    
    @classmethod
    def metrics(cls, metric_name: str) -> str:
        return cls.METRICS.format(metric_name=metric_name)


# Cache decorator
def cached(key_builder: Callable[[], str], ttl: int = None):
    """
    Decorator for caching function results.
    
    Usage:
        @cached(lambda: CacheKeys.user(user_id), ttl=300)
        def get_user(user_id):
            return database.get_user(user_id)
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Try to get from cache
            key = key_builder(*args, **kwargs)
            cached_value = RedisCache.get(key)
            if cached_value is not None:
                logger.debug("cache_hit", key=key)
                return cached_value
            
            # Get from source
            result = func(*args, **kwargs)
            
            # Store in cache
            if result is not None:
                RedisCache.set(key, result, ttl=ttl)
                logger.debug("cache_set", key=key)
            
            return result
        return wrapper
    return decorator


# Legacy compatibility
def get_redis_client():
    """Legacy function for backward compatibility"""
    if not RedisCache.ping():
        return None
    return RedisCache.get_client()
