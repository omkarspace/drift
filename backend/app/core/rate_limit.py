"""
Distributed rate limiting utility for Darpan API.

Uses slowapi backed by Redis (`storage_uri`) for consistent rate limiting across
multiple API replicas, with a clean fallback when slowapi is not installed.
"""

from __future__ import annotations

import logging
from typing import Callable

from app.core.config import get_settings

logger = logging.getLogger(__name__)

try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address

    _settings = get_settings()
    _storage_uri = _settings.redis.url if not _settings.is_testing else "memory://"
    try:
        limiter = Limiter(key_func=get_remote_address, storage_uri=_storage_uri)
    except Exception as exc:
        logger.warning("Redis rate-limit storage unavailable (%s); using memory://", exc)
        limiter = Limiter(key_func=get_remote_address, storage_uri="memory://")
except ImportError:

    class _FallbackLimiter:
        """No-op fallback when slowapi is not installed."""

        def limit(self, _rate: str) -> Callable:
            def decorator(func: Callable) -> Callable:
                return func

            return decorator

    limiter = _FallbackLimiter()  # type: ignore[assignment]
