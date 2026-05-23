"""
Caching layer for API responses.
"""

import time
import hashlib
import json
import logging
from typing import Optional, Any, Callable
from dataclasses import dataclass
from functools import wraps

logger = logging.getLogger(__name__)


@dataclass
class CacheEntry:
    """Cache entry with expiration."""
    value: Any
    expires_at: float


class Cache:
    """Simple in-memory cache with TTL."""
    
    def __init__(self, default_ttl: int = 300):
        self._cache: dict[str, CacheEntry] = {}
        self.default_ttl = default_ttl
        self._hits = 0
        self._misses = 0
    
    def get(self, key: str) -> Optional[Any]:
        """Get value from cache."""
        entry = self._cache.get(key)
        
        if entry is None:
            self._misses += 1
            return None
        
        if time.time() > entry.expires_at:
            del self._cache[key]
            self._misses += 1
            return None
        
        self._hits += 1
        return entry.value
    
    def set(self, key: str, value: Any, ttl: Optional[int] = None):
        """Set value in cache."""
        ttl = ttl or self.default_ttl
        self._cache[key] = CacheEntry(
            value=value,
            expires_at=time.time() + ttl
        )
    
    def delete(self, key: str):
        """Delete from cache."""
        self._cache.pop(key, None)
    
    def clear(self):
        """Clear all cache."""
        self._cache.clear()
    
    def stats(self) -> dict:
        """Get cache statistics."""
        total = self._hits + self._misses
        hit_rate = self._hits / total if total > 0 else 0
        
        return {
            "hits": self._hits,
            "misses": self._misses,
            "hit_rate": hit_rate,
            "size": len(self._cache)
        }


def cache_key(*args, **kwargs) -> str:
    """Generate cache key from args."""
    data = json.dumps({"args": args, "kwargs": kwargs}, sort_keys=True)
    return hashlib.md5(data.encode()).hexdigest()


def cached(ttl: int = 300, key_prefix: str = ""):
    """Decorator to cache function results."""
    def decorator(func: Callable):
        _cache = Cache(default_ttl=ttl)
        
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Skip caching in development
            if __import__("os").getenv("DEBUG") == "1":
                return func(*args, **kwargs)
            
            key = f"{key_prefix}:{func.__name__}:{cache_key(*args, **kwargs)}"
            
            cached_value = _cache.get(key)
            if cached_value is not None:
                logger.debug(f"Cache hit: {key}")
                return cached_value
            
            result = func(*args, **kwargs)
            _cache.set(key, result, ttl)
            logger.debug(f"Cache miss: {key}")
            
            return result
        
        wrapper.cache = _cache
        return wrapper
    
    return decorator


# Global cache instances
model_cache = Cache(default_ttl=60)
drift_cache = Cache(default_ttl=30)
health_cache = Cache(default_ttl=15)


prediction_cache = Cache(default_ttl=60)


def set_cached_prediction(model_id: str, features_hash: str, prediction: Any):
    key = f"pred:{model_id}:{features_hash}"
    prediction_cache.set(key, prediction)


def get_cached_prediction(model_id: str, features_hash: str) -> Optional[Any]:
    key = f"pred:{model_id}:{features_hash}"
    return prediction_cache.get(key)


redis_client = None


def get_redis_client():
    global redis_client
    if redis_client is None:
        try:
            import redis as redis_mod
            redis_client = redis_mod.from_url("redis://localhost:6379/0", decode_responses=True)
        except Exception:
            redis_client = None
    return redis_client
    key = f"pred:{model_id}:{features_hash}"
    return prediction_cache.get(key)


def invalidate_model_cache(model_id: str):
    """Invalidate model-related cache."""
    # In production, use Redis patterns
    pass


def invalidate_drift_cache(model_id: str):
    """Invalidate drift cache."""
    pass