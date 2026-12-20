"""
Global FastAPI exception handlers returning a consistent error envelope.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.core.exceptions import DarpanException

logger = logging.getLogger(__name__)


def _request_id(request: Request) -> str:
    return (
        getattr(request.state, "request_id", None)
        or request.headers.get("X-Request-ID")
        or f"req_{uuid.uuid4().hex[:12]}"
    )


def _error_payload(
    *,
    code: str,
    message: str,
    request_id: str,
    details: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "request_id": request_id,
            "details": details or {},
        },
        # Backward-compatible field for clients inspecting FastAPI's `detail`
        "detail": message,
    }


def register_exception_handlers(app: FastAPI) -> None:
    """Attach standardized exception handlers to the FastAPI app."""

    @app.exception_handler(DarpanException)
    async def darpan_exception_handler(
        request: Request, exc: DarpanException
    ) -> JSONResponse:
        req_id = _request_id(request)
        if exc.status_code >= 500:
            logger.error(
                "[%s] DarpanException %s: %s", req_id, exc.code, exc.message
            )
        else:
            logger.warning(
                "[%s] DarpanException %s: %s", req_id, exc.code, exc.message
            )
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code=exc.code,
                message=exc.message,
                request_id=req_id,
                details=exc.details,
            ),
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(
        request: Request, exc: HTTPException
    ) -> JSONResponse:
        req_id = _request_id(request)
        message = exc.detail if isinstance(exc.detail, str) else "Request failed"
        details = exc.detail if isinstance(exc.detail, dict) else {}
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code=f"HTTP_{exc.status_code}",
                message=message,
                request_id=req_id,
                details=details,
            ),
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        req_id = _request_id(request)
        errors = [
            {
                "field": ".".join(str(loc) for loc in err.get("loc", [])),
                "message": err.get("msg", "Invalid value"),
                "type": err.get("type", "value_error"),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content=_error_payload(
                code="VALIDATION_ERROR",
                message="Request validation failed",
                request_id=req_id,
                details={"fields": errors},
            ),
        )

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(
        request: Request, exc: SQLAlchemyError
    ) -> JSONResponse:
        req_id = _request_id(request)
        logger.exception("[%s] Database error: %s", req_id, exc)
        settings = get_settings()
        message = (
            f"Database error: {exc}"
            if settings.debug and not settings.is_production
            else "A database error occurred. Please try again later."
        )
        return JSONResponse(
            status_code=500,
            content=_error_payload(
                code="DATABASE_ERROR",
                message=message,
                request_id=req_id,
            ),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        req_id = _request_id(request)
        logger.exception("[%s] Unhandled exception: %s", req_id, exc)
        settings = get_settings()
        message = (
            str(exc)
            if settings.debug and not settings.is_production
            else "An unexpected internal error occurred."
        )
        return JSONResponse(
            status_code=500,
            content=_error_payload(
                code="INTERNAL_SERVER_ERROR",
                message=message,
                request_id=req_id,
            ),
        )
