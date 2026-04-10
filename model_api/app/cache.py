"""
Redis cache helpers.
"""

import json
import logging
from typing import Optional, Dict

from app.database import current_tenant_id, REDIS_AVAILABLE

logger = logging.getLogger(__name__)

try:
    import redis
except ImportError:
    redis = None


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


async def get_cached_prediction(prediction_id: str) -> Optional[Dict]:
    """Get prediction from cache"""
    redis_client = get_redis_client()
    if not redis_client:
        return None
    try:
        scoped_key = get_scoped_key(f"prediction:{prediction_id}")
        cached = redis_client.get(scoped_key)
        if cached:
            return json.loads(cached)
    except Exception as e:
        logger.warning("cache_get_failed: %s", e)
    return None


async def set_cached_prediction(prediction_id: str, data: Dict, ttl: int = CACHE_TTL):
    """Cache prediction"""
    redis_client = get_redis_client()
    if not redis_client:
        return
    try:
        scoped_key = get_scoped_key(f"prediction:{prediction_id}")
        redis_client.setex(scoped_key, ttl, json.dumps(data))
    except Exception as e:
        logger.warning("cache_set_failed: %s", e)
