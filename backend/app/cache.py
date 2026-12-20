"""
Multi-replica shared caching layer (Redis primary, TTL in-memory fallback).
"""

from __future__ import annotations

import hashlib
import json
import logging
import time
from dataclasses import dataclass
from functools import wraps
from typing import Any, Callable, Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis_client: Any = None
_redis_checked = False


def get_redis_client():
    """Return a shared Redis client if reachable, else None."""
    global _redis_client, _redis_checked
    if _redis_checked:
        return _redis_client
    _redis_checked = True
    try:
        import redis

        client = redis.from_url(
            get_settings().redis.url,
            decode_responses=True,
            socket_connect_timeout=1.5,
        )
        client.ping()
        _redis_client = client
        logger.info("Connected shared cache to Redis.")
    except Exception as exc:
        logger.warning("Redis cache unavailable; using in-memory TTL fallback: %s", exc)
        _redis_client = None
    return _redis_client


@dataclass
class CacheEntry:
    value: Any
    expires_at: float


class Cache:
    """Shared Redis-backed cache with transparent in-memory TTL fallback."""

    def __init__(self, default_ttl: int = 300, namespace: str = "darpan:cache") -> None:
        self._local: dict[str, CacheEntry] = {}
        self.default_ttl = default_ttl
        self.namespace = namespace
        self._hits = 0
        self._misses = 0

    def _rkey(self, key: str) -> str:
        return f"{self.namespace}:{key}"

    def get(self, key: str) -> Optional[Any]:
        client = get_redis_client()
        if client is not None:
            try:
                raw = client.get(self._rkey(key))
                if raw is not None:
                    self._hits += 1
                    return json.loads(raw)
                self._misses += 1
                return None
            except Exception as exc:
                logger.warning("Redis GET failed (%s); falling back to local cache.", exc)

        entry = self._local.get(key)
        if entry is None:
            self._misses += 1
            return None
        if time.time() > entry.expires_at:
            del self._local[key]
            self._misses += 1
            return None
        self._hits += 1
        return entry.value

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        ttl_sec = ttl or self.default_ttl
        client = get_redis_client()
        if client is not None:
            try:
                client.setex(self._rkey(key), ttl_sec, json.dumps(value, default=str))
                return
            except Exception as exc:
                logger.warning("Redis SETEX failed (%s); falling back to local cache.", exc)

        self._local[key] = CacheEntry(value=value, expires_at=time.time() + ttl_sec)

    def delete(self, key: str) -> None:
        client = get_redis_client()
        if client is not None:
            try:
                client.delete(self._rkey(key))
            except Exception:
                pass
        self._local.pop(key, None)

    def clear(self) -> None:
        self._local.clear()

    def stats(self) -> dict:
        total = self._hits + self._misses
        return {
            "hits": self._hits,
            "misses": self._misses,
            "hit_rate": round(self._hits / total, 4) if total else 0.0,
            "local_size": len(self._local),
            "backend": "redis" if get_redis_client() is not None else "memory",
        }


def cache_key(*args, **kwargs) -> str:
    data = json.dumps({"args": args, "kwargs": kwargs}, sort_keys=True, default=str)
    return hashlib.sha256(data.encode("utf-8")).hexdigest()[:32]


def cached(ttl: int = 300, key_prefix: str = ""):
    def decorator(func: Callable):
        _cache = Cache(default_ttl=ttl, namespace=f"darpan:{key_prefix or func.__name__}")

        @wraps(func)
        def wrapper(*args, **kwargs):
            if get_settings().debug:
                return func(*args, **kwargs)
            key = f"{func.__name__}:{cache_key(*args, **kwargs)}"
            hit = _cache.get(key)
            if hit is not None:
                return hit
            result = func(*args, **kwargs)
            _cache.set(key, result, ttl)
            return result

        wrapper.cache = _cache  # type: ignore[attr-defined]
        return wrapper

    return decorator


model_cache = Cache(default_ttl=60, namespace="darpan:models")
drift_cache = Cache(default_ttl=30, namespace="darpan:drift")
health_cache = Cache(default_ttl=15, namespace="darpan:health")
prediction_cache = Cache(default_ttl=60, namespace="darpan:predictions")


def set_cached_prediction(key: str, value: Any, ttl: int = 60) -> None:
    """Cache a prediction response in the shared prediction cache."""
    prediction_cache.set(key, value, ttl=ttl)


def get_cached_prediction(key: str) -> Optional[Any]:
    """Fetch a cached prediction response."""
    return prediction_cache.get(key)
