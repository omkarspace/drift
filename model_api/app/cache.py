"""
Redis cache helpers.

Note: This module provides a lightweight RedisCache wrapper that can be
constructed with a pre-created Redis client instance. Tests in this repo
expect a RedisCache that can be instantiated with a mock client and used
via .set(..) and .get(..) to exercise key-namespacing per-tenant.
"""

import json
import logging
import os
from typing import Optional, Dict

from app.database import current_tenant_id, REDIS_AVAILABLE

logger = logging.getLogger(__name__)

try:
    import redis
except ImportError:
    redis = None

# Fallback Redis URL default for legacy helper (not used by tests directly)
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")


def get_redis_client():
    """Get Redis client if available"""
    if not REDIS_AVAILABLE:
        return None
    try:
        return redis.Redis.from_url(REDIS_URL, decode_responses=True)
    except Exception as e:
        logger.warning("redis_connection_failed: %s", e)
        return None


def get_scoped_key(key: str) -> str:
    """Namespace a key by tenant_id if available"""
    tenant_id = current_tenant_id.get()
    if tenant_id:
        return f"tenant:{tenant_id}:{key}"
    return key



# ---------------------------------------------------------------------------
# Minimal, tenant-aware RedisCache interface (test-friendly)
# This is a lightweight wrapper used by unit tests that provide a mocked
# Redis client. It prefixes all keys with the current tenant context as
# "tenant:<id>:<key>" and falls back to the global tenant when none is set.
class RedisCache:
    """Simple Redis cache facade with per-tenant key prefixing.

    This class is intentionally small and dependency-free for tests. It
    delegates all actual Redis calls to the provided client instance.
    """

    def __init__(self, client):
        # The test harness passes a mocked Redis client here
        self._client = client

    def _scoped_key(self, key: str) -> str:
        """Compute a tenant-scoped key using the same pattern as the rest
        of the codebase: tenant:<id>:<key> or tenant:global:<key> when no
        tenant is configured.
        """
        tenant_id = current_tenant_id.get()
        if tenant_id:
            return f"tenant:{tenant_id}:{key}"
        return f"tenant:global:{key}"

    def set(self, key: str, value, ttl: Optional[int] = None) -> bool:
        """Set a value in Redis with optional TTL, using namespaced key."""
        scoped = self._scoped_key(key)
        try:
            if ttl is not None:
                # Use SETEX when TTL is provided
                self._client.setex(scoped, ttl, json.dumps(value))
            else:
                self._client.set(scoped, json.dumps(value))
            return True
        except Exception as e:
            logger.warning("redis_cache_set_failed: %s", e)
            return False

    def get(self, key: str):
        """Get a value from Redis by namespaced key."""
        scoped = self._scoped_key(key)
        try:
            value = self._client.get(scoped)
            if value is None:
                return None
            return json.loads(value)
        except Exception as e:
            logger.warning("redis_cache_get_failed: %s", e)
            return None
