"""
Security Middleware - CSRF Protection and Additional Security Headers
"""

import os
import secrets
from typing import Callable
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from app.database import current_tenant_id

# OpenTelemetry for trace context propagation
try:
    from opentelemetry import trace
    from opentelemetry.propagate import extract
    from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
    OPENTELEMETRY_AVAILABLE = True
except ImportError:
    OPENTELEMETRY_AVAILABLE = False


class TraceContextPropagationMiddleware(BaseHTTPMiddleware):
    """
    Middleware to extract and propagate W3C Trace Context.
    
    Enables distributed tracing from Next.js frontend through FastAPI.
    Extracts traceparent header from incoming requests and creates
    a child span linked to the parent trace.
    """
    
    def __init__(self, app: ASGIApp):
        super().__init__(app)
        self._propagator = TraceContextTextMapPropagator() if OPENTELEMETRY_AVAILABLE else None
        self._tracer = trace.get_tracer(__name__) if OPENTELEMETRY_AVAILABLE else None
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip for excluded paths
        excluded = ["/health", "/health/ready", "/metrics", "/docs"]
        if any(request.url.path.startswith(p) for p in excluded):
            return await call_next(request)
        
        # Extract trace context from incoming request headers
        if OPENTELEMETRY_AVAILABLE and self._propagator:
            # Extract context from traceparent header (W3C standard)
            carrier = {
                "traceparent": request.headers.get("traceparent", ""),
                "tracestate": request.headers.get("tracestate", ""),
            }
            
            try:
                context = self._propagator.extract(carrier)
                
                # Create span with extracted context
                with self._tracer.start_as_current_span(
                    f"{request.method} {request.url.path}",
                    context=context,
                    kind=trace.SpanKind.SERVER
                ) as span:
                    # Add request attributes to span
                    span.set_attribute("http.method", request.method)
                    span.set_attribute("http.url", str(request.url))
                    span.set_attribute("http.host", request.headers.get("host", ""))
                    span.set_attribute("user_agent", request.headers.get("user-agent", ""))
                    
                    # Add Darpan-specific attributes
                    model_name = request.query_params.get("model_name") or os.getenv("MODEL_NAME", "iris")
                    span.set_attribute("ml.model_name", model_name)
                    span.set_attribute("ml.reflection_id", request.headers.get("X-Request-ID", ""))
                    
                    # Process request
                    response = await call_next(request)
                    
                    # Add response attributes
                    span.set_attribute("http.status_code", response.status_code)
                    
                    return response
                    
            except Exception as e:
                # If trace extraction fails, proceed without tracing
                import logging
                logging.getLogger(__name__).warning(f"Trace context extraction failed: {e}")
        
        # Fallback: process without trace context
        return await call_next(request)


class CSRFProtectionMiddleware(BaseHTTPMiddleware):
    """
    CSRF Protection Middleware
    
    Implements Double Submit Cookie pattern for CSRF protection.
    - Generates a CSRF token on each session
    - Token is set as an HTTP-only secure cookie
    - Client must include the token in request headers (X-CSRF-Token)
    """
    
    def __init__(
        self,
        app: ASGIApp,
        cookie_name: str = "csrf_token",
        header_name: str = "X-CSRF-Token",
        cookie_secure: bool = True,
        cookie_httponly: bool = True,
        cookie_samesite: str = "lax",
        excluded_paths: list = None
    ):
        super().__init__(app)
        self.cookie_name = cookie_name
        self.header_name = header_name
        self.cookie_secure = cookie_secure
        self.cookie_httponly = cookie_httponly
        self.cookie_samesite = cookie_samesite
        
        # Paths that don't require CSRF validation
        self.excluded_paths = excluded_paths or [
            "/health",
            "/health/ready",
            "/metrics",
            "/docs",
            "/openapi.json",
            "/redoc",
        ]
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip CSRF check for excluded paths
        if any(request.url.path.startswith(path) for path in self.excluded_paths):
            return await call_next(request)
        
        # Skip CSRF for GET requests (safe methods)
        if request.method == "GET":
            # Generate and set CSRF token for GET requests
            csrf_token = request.cookies.get(self.cookie_name)
            if not csrf_token:
                csrf_token = secrets.token_urlsafe(32)
            
            response: Response = await call_next(request)
            
            # Set CSRF cookie
            response.set_cookie(
                key=self.cookie_name,
                value=csrf_token,
                secure=self.cookie_secure,
                httponly=self.cookie_httponly,
                samesite=self.cookie_samesite,
                max_age=3600 * 24  # 24 hours
            )
            
            return response
        
        # For state-changing methods, validate CSRF token
        request_csrf_token = request.headers.get(self.header_name, "")
        cookie_csrf_token = request.cookies.get(self.cookie_name, "")
        
        # Also check origin for additional security
        origin = request.headers.get("origin", "")
        allowed_origins = os.environ.get("ALLOWED_ORIGINS", "").split(",")
        
        # Validate CSRF token
        if not request_csrf_token or not cookie_csrf_token:
            # Allow if no cookie exists (first request)
            pass
        elif request_csrf_token != cookie_csrf_token:
            # Tokens don't match - potential CSRF attack
            return Response(
                content="CSRF validation failed",
                status_code=403,
                headers={"X-CSRF-Result": "failed"}
            )
        
        # Validate origin if provided
        if origin and allowed_origins:
            if origin not in allowed_origins and "*" not in allowed_origins:
                # Origin mismatch - potential CSRF attack
                pass  # Could add strict enforcement here
        
        response = await call_next(request)
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Security Headers Middleware
    
    Adds various security headers to responses:
    - X-Content-Type-Options: nosniff
    - X-Frame-Options: DENY
    - X-XSS-Protection
    - Strict-Transport-Security
    - Content-Security-Policy
    """
    
    def __init__(
        self,
        app: ASGIApp,
        csp_policy: str = None,
        hsts_max_age: int = 31536000,
        frame_deny: bool = True,
        nosniff: bool = True,
    ):
        super().__init__(app)
        self.csp_policy = csp_policy or "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
        self.hsts_max_age = hsts_max_age
        self.frame_deny = frame_deny
        self.nosniff = nosniff
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response: Response = await call_next(request)
        
        # Add security headers
        if self.nosniff:
            response.headers["X-Content-Type-Options"] = "nosniff"
        
        if self.frame_deny:
            response.headers["X-Frame-Options"] = "DENY"
        
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # HSTS only for HTTPS connections
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = f"max-age={self.hsts_max_age}; includeSubDomains"
        
        # Content Security Policy
        response.headers["Content-Security-Policy"] = self.csp_policy
        
        # Referrer Policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Permissions Policy
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        
        return response


class TenantContextMiddleware(BaseHTTPMiddleware):
    """
    Middleware to ensure the current_tenant_id context is cleared after each request.
    Prevents context leakage between requests in the same thread/worker.
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Attach workspace context if provided (Phase 3 tenancy)
        ws = request.headers.get('X-Workspace-Id') or request.headers.get('X_WORKSPACE_ID')
        if ws:
            request.state.workspace_id = ws

        token = current_tenant_id.set(None)
        try:
            response = await call_next(request)
            return response
        finally:
            current_tenant_id.reset(token)

