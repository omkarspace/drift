"""
Security Headers Middleware
- Adds HTTP security headers to all responses
- Implements OWASP recommendations
"""

import time
from typing import Callable
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

from .security_config import SecurityConfig


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Middleware to add security headers to all responses.
    Implements OWASP recommendations for web application security.
    """
    
    def __init__(self, app: ASGIApp):
        super().__init__(app)
        self.config = SecurityConfig
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Process the request
        response = await call_next(request)
        
        # Add security headers
        self._add_security_headers(response, request)
        
        return response
    
    def _add_security_headers(self, response: Response, request: Request):
        """Add all security headers to the response"""
        
        # HSTS - Force HTTPS (only in production)
        if self.config.is_production():
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )
        
        # Content Security Policy
        csp_policy = self._get_csp_policy()
        response.headers["Content-Security-Policy"] = csp_policy
        
        # X-Frame-Options - Prevent clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        
        # X-Content-Type-Options - Prevent MIME type sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        
        # X-XSS-Protection - Legacy browser support
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # Referrer-Policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Permissions-Policy
        response.headers["Permissions-Policy"] = (
            "accelerometer=(), "
            "camera=(), "
            "geolocation=(), "
            "gyroscope=(), "
            "magnetometer=(), "
            "microphone=(), "
            "payment=(), "
            "usb=()"
        )
        
        # Cache-Control for sensitive responses
        if self._is_sensitive_endpoint(request.url.path):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response.headers["Pragma"] = "no-cache"
        
        # Remove server identification
        response.headers["Server"] = "ML Model API"
        
        # Custom header for API version
        response.headers["X-API-Version"] = "1.0.0"
    
    def _get_csp_policy(self) -> str:
        """Generate Content Security Policy based on environment"""
        
        if self.config.is_production():
            # Strict CSP for production
            return (
                "default-src 'self'; "
                "script-src 'self'; "
                "style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data:; "
                "font-src 'self'; "
                "connect-src 'self'; "
                "frame-ancestors 'none'; "
                "form-action 'self'; "
                "base-uri 'self'; "
                "object-src 'none'"
            )
        else:
            # More permissive for development
            return (
                "default-src 'self' 'unsafe-inline' 'unsafe-eval'; "
                "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
                "style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data: blob:; "
                "font-src 'self' data:; "
                "connect-src 'self' ws: wss: http: https:; "
                "frame-ancestors 'none'"
            )
    
    def _is_sensitive_endpoint(self, path: str) -> bool:
        """Check if endpoint returns sensitive data"""
        sensitive_paths = [
            "/token",
            "/login",
            "/admin",
            "/api-key",
            "/metrics",
            "/health",
        ]
        return any(path.startswith(sp) for sp in sensitive_paths)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Simple rate limiting middleware.
    For production, use slowapi or Redis-based rate limiting.
    """
    
    def __init__(self, app: ASGIApp):
        super().__init__(app)
        self.config = SecurityConfig
        self._request_counts = {}
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if not self.config.RATE_LIMIT_ENABLED:
            return await call_next(request)
        
        # Get client identifier
        client_id = self._get_client_id(request)
        current_time = int(time.time())
        
        # Check rate limit
        if self._is_rate_limited(client_id, current_time):
            return JSONResponse(
                status_code=429,
                content={
                    "error": "Rate limit exceeded",
                    "message": "Too many requests. Please try again later.",
                    "retry_after": self._get_retry_after(client_id)
                },
                headers={
                    "Retry-After": str(self._get_retry_after(client_id)),
                    "X-RateLimit-Limit": str(self.config.RATE_LIMIT_REQUESTS),
                    "X-RateLimit-Remaining": "0"
                }
            )
        
        # Increment request count
        self._increment_request(client_id, current_time)
        
        response = await call_next(request)
        
        # Add rate limit headers
        remaining = self._get_remaining_requests(client_id, current_time)
        response.headers["X-RateLimit-Limit"] = str(self.config.RATE_LIMIT_REQUESTS)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        
        return response
    
    def _get_client_id(self, request: Request) -> str:
        """Get unique identifier for client"""
        # Try to get API key
        api_key = request.headers.get("X-API-Key")
        if api_key:
            return f"api_key:{api_key}"
        
        # Fall back to IP address
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return f"ip:{forwarded.split(',')[0].strip()}"
        
        return f"ip:{request.client.host if request.client else 'unknown'}"
    
    def _is_rate_limited(self, client_id: str, current_time: int) -> bool:
        """Check if client has exceeded rate limit"""
        window = self._get_time_window(current_time)
        key = f"{client_id}:{window}"
        
        count = self._request_counts.get(key, 0)
        return count >= self.config.RATE_LIMIT_REQUESTS
    
    def _increment_request(self, client_id: str, current_time: int):
        """Increment request count for client"""
        window = self._get_time_window(current_time)
        key = f"{client_id}:{window}"
        
        self._request_counts[key] = self._request_counts.get(key, 0) + 1
        
        # Clean old entries periodically
        if len(self._request_counts) > 10000:
            self._cleanup_old_entries(current_time)
    
    def _get_remaining_requests(self, client_id: str, current_time: int) -> int:
        """Get remaining requests for client"""
        window = self._get_time_window(current_time)
        key = f"{client_id}:{window}"
        
        count = self._request_counts.get(key, 0)
        return max(0, self.config.RATE_LIMIT_REQUESTS - count)
    
    def _get_retry_after(self, client_id: str) -> int:
        """Get seconds until rate limit resets"""
        current_time = int(time.time())
        window = self._get_time_window(current_time)
        
        if self.config.RATE_LIMIT_WINDOW == "second":
            return 1
        elif self.config.RATE_LIMIT_WINDOW == "minute":
            return 60 - (current_time % 60)
        elif self.config.RATE_LIMIT_WINDOW == "hour":
            return 3600 - (current_time % 3600)
        else:
            return 60
    
    def _get_time_window(self, timestamp: int) -> int:
        """Get time window for rate limiting"""
        if self.config.RATE_LIMIT_WINDOW == "second":
            return timestamp
        elif self.config.RATE_LIMIT_WINDOW == "minute":
            return timestamp // 60
        elif self.config.RATE_LIMIT_WINDOW == "hour":
            return timestamp // 3600
        else:
            return timestamp // 60
    
    def _cleanup_old_entries(self, current_time: int):
        """Remove old rate limit entries"""
        current_window = self._get_time_window(current_time)
        keys_to_remove = [
            key for key in self._request_counts.keys()
            if int(key.split(":")[-1]) < current_window - 10
        ]
        for key in keys_to_remove:
            del self._request_counts[key]
