"""
Advanced cache patterns: TTL, memoization, and invalidation.
"""

import json
import hashlib
import logging
import time
from typing import Any, Callable, Dict, Optional, Type, TypeVar
from functools import wraps

from app.cache import get_redis_client, REDIS_AVAILABLE

logger = logging.getLogger(__name__)

T = TypeVar('T')


class CacheEntry:
    """Cache entry with metadata."""
    
    def __init__(self, value: Any, ttl: int, created_at: float):
        self.value = value
        self.ttl = ttl
        self.created_at = created_at
    
    def is_expired(self) -> bool:
        return time.time() > (self.created_at + self.ttl)
    
    def to_dict(self) -> dict:
        return {
            "value": self.value,
            "ttl": self.ttl,
            "created_at": self.created_at
        }
    
    @classmethod
    def from_dict(cls, data: dict) -> "CacheEntry":
        return cls(
            value=data.get("value"),
            ttl=data.get("ttl", 300),
            created_at=data.get("created_at", time.time())
        )


class CacheManager:
    """Advanced cache manager with patterns."""
    
    def __init__(self, key_prefix: str = "cache"):
        self.key_prefix = key_prefix
        self.client = None
    
    def _get_client(self):
        if not self.client:
            self.client = get_redis_client()
        return self.client
    
    def _make_key(self, key: str, namespace: Optional[str] = None) -> str:
        parts = [self.key_prefix]
        if namespace:
            parts.append(namespace)
        parts.append(key)
        return ":".join(parts)
    
    def get(self, key: str, namespace: Optional[str] = None) -> Optional[Any]:
        """Get value from cache."""
        if not REDIS_AVAILABLE:
            return None
        
        client = self._get_client()
        if not client:
            return None
        
        try:
            full_key = self._make_key(key, namespace)
            data = client.get(full_key)
            if not data:
                return None
            
            entry_data = json.loads(data)
            entry = CacheEntry.from_dict(entry_data)
            
            if entry.is_expired():
                client.delete(full_key)
                return None
            
            return entry.value
        except Exception as e:
            logger.warning(f"cache_get_error: key={key} error={e}")
            return None
    
    def set(
        self, 
        key: str, 
        value: Any, 
        ttl: int = 300,
        namespace: Optional[str] = None
    ) -> bool:
        """Set value in cache with TTL."""
        if not REDIS_AVAILABLE:
            return False
        
        client = self._get_client()
        if not client:
            return False
        
        try:
            full_key = self._make_key(key, namespace)
            entry = CacheEntry(value=value, ttl=ttl, created_at=time.time())
            client.setex(full_key, ttl, json.dumps(entry.to_dict()))
            return True
        except Exception as e:
            logger.warning(f"cache_set_error: key={key} error={e}")
            return False
    
    def delete(self, key: str, namespace: Optional[str] = None) -> bool:
        """Delete a key from cache."""
        if not REDIS_AVAILABLE:
            return False
        
        client = self._get_client()
        if not client:
            return False
        
        try:
            full_key = self._make_key(key, namespace)
            client.delete(full_key)
            return True
        except Exception as e:
            logger.warning(f"cache_delete_error: key={key} error={e}")
            return False
    
    def clear_namespace(self, namespace: str) -> int:
        """Clear all keys in a namespace."""
        if not REDIS_AVAILABLE:
            return 0
        
        client = self._get_client()
        if not client:
            return 0
        
        try:
            pattern = self._make_key("*", namespace)
            keys = client.keys(pattern)
            if keys:
                return client.delete(*keys)
            return 0
        except Exception as e:
            logger.warning(f"cache_clear_namespace_error: namespace={namespace} error={e}")
            return 0
    
    def invalidate_pattern(self, pattern: str, namespace: Optional[str] = None) -> int:
        """Invalidate all keys matching a pattern."""
        if not REDIS_AVAILABLE:
            return 0
        
        client = self._get_client()
        if not client:
            return 0
        
        try:
            full_pattern = self._make_key(pattern, namespace)
            keys = client.keys(full_pattern)
            if keys:
                return client.delete(*keys)
            return 0
        except Exception as e:
            logger.warning(f"cache_invalidate_pattern_error: pattern={pattern} error={e}")
            return 0


def memoize(ttl: int = 300, key_prefix: Optional[str] = None):
    """Decorator to memoize function results."""
    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        cache = CacheManager(key_prefix=key_prefix or func.__name__)
        
        @wraps(func)
        def wrapper(*args, **kwargs) -> T:
            # Generate cache key from args/kwargs
            key_data = json.dumps({"args": args, "kwargs": kwargs}, sort_keys=True)
            key_hash = hashlib.md5(key_data.encode()).hexdigest()
            
            # Try cache first
            cached = cache.get(key_hash)
            if cached is not None:
                return cached
            
            # Compute and cache
            result = func(*args, **kwargs)
            cache.set(key_hash, result, ttl)
            return result
        
        @wraps(func)
        async def async_wrapper(*args, **kwargs) -> T:
            key_data = json.dumps({"args": args, "kwargs": kwargs}, sort_keys=True)
            key_hash = hashlib.md5(key_data.encode()).hexdigest()
            
            cached = cache.get(key_hash)
            if cached is not None:
                return cached
            
            result = await func(*args, **kwargs)
            cache.set(key_hash, result, ttl)
            return result
        
        import asyncio
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        return wrapper
    
    return decorator


def cache_aside(key_func: Callable[..., str]):
    """Decorator for cache-aside pattern."""
    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        cache = CacheManager(key_prefix=func.__name__)
        
        @wraps(func)
        def wrapper(*args, **kwargs) -> T:
            cache_key = key_func(*args, **kwargs)
            
            cached = cache.get(cache_key)
            if cached is not None:
                return cached
            
            result = func(*args, **kwargs)
            cache.set(cache_key, result)
            return result
        
        return wrapper
    
    return decorator


# Global cache managers for common patterns
metrics_cache = CacheManager(key_prefix="metrics")
models_cache = CacheManager(key_prefix="models")
user_cache = CacheManager(key_prefix="users")