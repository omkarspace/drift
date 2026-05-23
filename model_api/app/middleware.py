"""
Middleware for FastAPI.
"""

import time
import uuid
import logging
from typing import Callable
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.rate_limiter import get_rate_limiter, rate_limit_key

logger = logging.getLogger(__name__)


class RequestIDMiddleware(BaseHTTPMiddleware):
    """Add unique request ID to each request."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id

        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id

        return response


class TimingMiddleware(BaseHTTPMiddleware):
    """Log request timing."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        start = time.time()

        response = await call_next(request)

        duration = time.time() - start
        response.headers["X-Response-Time"] = str(duration)

        logger.info(
            f"{request.method} {request.url.path} - {response.status_code} - {duration:.3f}s"
        )

        return response


class CacheControlMiddleware(BaseHTTPMiddleware):
    """Add cache control headers."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)

        if request.url.path.startswith("/static"):
            response.headers["Cache-Control"] = "public, max-age=31536000"
        elif request.url.path.startswith("/api"):
            response.headers["Cache-Control"] = "no-cache"

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting per API key / user."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if not request.url.path.startswith("/api"):
            return await call_next(request)

        user_id = getattr(request.state, "user_id", "anonymous")
        key = rate_limit_key(user_id, request.url.path)
        limiter = get_rate_limiter()
        status = limiter.check(key)

        if not status.allowed:
            logger.warning("rate_limit_exceeded", user=user_id, path=request.url.path)
            return Response(
                status_code=429,
                content="Rate limit exceeded. Try again later.",
                headers={
                    "Retry-After": str(max(1, status.reset_at - int(time.time()))),
                    "X-RateLimit-Remaining": "0",
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Remaining"] = str(status.remaining)
        response.headers["X-RateLimit-Reset"] = str(status.reset_at)

        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        return response


def setup_middleware(app):
    """Apply all middleware to the app."""
    from fastapi import FastAPI

    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(CacheControlMiddleware)
    app.add_middleware(TimingMiddleware)
    app.add_middleware(RequestIDMiddleware)