"""
Unified rate limiting utility for Darpan API.

Uses slowapi when installed, otherwise falls back to a lightweight decorator
so endpoints remain testable without optional dependencies.
"""

from __future__ import annotations

from typing import Callable

try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address

    limiter = Limiter(key_func=get_remote_address)
except ImportError:

    class _FallbackLimiter:
        """No-op fallback when slowapi is not installed."""

        def limit(self, _rate: str) -> Callable:
            def decorator(func: Callable) -> Callable:
                return func

            return decorator

    limiter = _FallbackLimiter()  # type: ignore[assignment]
