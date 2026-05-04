"""
Request ID middleware and utilities for distributed tracing.
"""

import uuid
import time
from typing import Optional, Callable
from fastapi import Request, Response
from fastapi.dependencies.utils import get_body
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.datastructures import Headers


class RequestContext:
    """Request context with tracing information."""
    
    def __init__(self, request_id: str, start_time: float):
        self.request_id = request_id
        self.start_time = start_time
        self.end_time: Optional[float] = None
        self.status_code: Optional[int] = None
        self.error: Optional[str] = None
    
    @property
    def duration_ms(self) -> Optional[float]:
        if self.end_time:
            return (self.end_time - self.start_time) * 1000
        return None
    
    def to_dict(self) -> dict:
        return {
            "request_id": self.request_id,
            "duration_ms": self.duration_ms,
            "status_code": self.status_code,
            "error": self.error
        }


_request_context: Optional[RequestContext] = None


def get_request_id() -> str:
    """Get the current request ID."""
    return _request_context.request_id if _request_context else str(uuid.uuid4())


class RequestTracingMiddleware(BaseHTTPMiddleware):
    """Middleware that adds request ID to all responses."""
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        global _request_context
        
        # Get or generate request ID
        request_id = request.headers.get("X-Request-ID")
        if not request_id:
            request_id = str(uuid.uuid4())
        
        start_time = time.time()
        _request_context = RequestContext(request_id, start_time)
        
        # Process request
        try:
            response = await call_next(request)
            status_code = response.status_code
            _request_context.status_code = status_code
            response.headers["X-Request-ID"] = request_id
            response.headers["X-Response-Time"] = str(int((time.time() - start_time) * 1000))
        except Exception as e:
            _request_context.error = str(e)
            _request_context.status_code = 500
            raise
        finally:
            _request_context.end_time = time.time()
            _request_context = None
        
        return response


def get_client_ip(request: Request) -> str:
    """Get client IP address, respecting proxies."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    return request.client.host if request.client else "unknown"


def get_user_agent(request: Request) -> str:
    """Get user agent from request."""
    return request.headers.get("User-Agent", "unknown")


def create_trace_header(parent_id: str) -> dict:
    """Create trace headers for downstream services."""
    return {
        "X-Request-ID": str(uuid.uuid4()),
        "X-Parent-Request-ID": parent_id,
        "X-Trace-Time": str(time.time())
    }


class TraceContext:
    """Context manager for tracing a block of code."""
    
    def __init__(self, operation: str):
        self.operation = operation
        self.request_id = get_request_id()
        self.start_time = time.time()
        self.error: Optional[str] = None
    
    def __enter__(self):
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        duration = (time.time() - self.start_time) * 1000
        if exc_type:
            self.error = str(exc_val)
            # Log error trace
            import logging
            logging.getLogger("tracing").error(
                f"{self.operation} error: {self.error} "
                f"request_id={self.request_id} duration_ms={duration:.2f}"
            )
        return False
    
    async def __aenter__(self):
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        return self.__exit__(exc_type, exc_val, exc_tb)


def trace_operation(operation: str):
    """Decorator to trace a function's execution."""
    def decorator(func: Callable):
        async def async_wrapper(*args, **kwargs):
            with TraceContext(operation):
                return await func(*args, **kwargs)
        
        def sync_wrapper(*args, **kwargs):
            with TraceContext(operation):
                return func(*args, **kwargs)
        
        import asyncio
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        return sync_wrapper
    
    return decorator