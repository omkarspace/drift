"""
Redis cache helpers.
"""

import json
import logging
from typing import Optional, Dict

from app.config import REDIS_URL, CACHE_TTL, REDIS_AVAILABLE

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


async def get_cached_prediction(prediction_id: str) -> Optional[Dict]:
    """Get prediction from cache"""
    redis_client = get_redis_client()
    if not redis_client:
        return None
    try:
        cached = redis_client.get(f"prediction:{prediction_id}")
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
        redis_client.setex(f"prediction:{prediction_id}", ttl, json.dumps(data))
    except Exception as e:
        logger.warning("cache_set_failed: %s", e)
