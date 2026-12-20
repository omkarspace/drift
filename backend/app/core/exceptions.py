"""
Unified domain and HTTP exception hierarchy for Darpan API.
"""

from __future__ import annotations

from typing import Any, Dict, Optional


class DarpanException(Exception):
    """Base exception for all Darpan errors."""

    def __init__(
        self,
        message: str,
        *,
        code: str = "INTERNAL_ERROR",
        status_code: int = 500,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}
        super().__init__(message)


class APIException(DarpanException):
    """Generic API error with explicit HTTP status code."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        code: str = "API_ERROR",
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        super().__init__(
            message, code=code, status_code=status_code, details=details
        )


class AuthenticationError(APIException):
    def __init__(self, message: str = "Authentication failed") -> None:
        super().__init__(message, status_code=401, code="AUTHENTICATION_ERROR")


class AuthorizationError(APIException):
    def __init__(self, message: str = "Not authorized to perform this action") -> None:
        super().__init__(message, status_code=403, code="AUTHORIZATION_ERROR")


class NotFoundError(APIException):
    def __init__(self, resource: str = "Resource") -> None:
        super().__init__(
            f"{resource} not found", status_code=404, code="RESOURCE_NOT_FOUND"
        )


class ConflictError(APIException):
    def __init__(self, message: str = "Resource already exists") -> None:
        super().__init__(message, status_code=409, code="CONFLICT")


class InvalidInputException(APIException):
    def __init__(
        self, message: str = "Invalid input", details: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(
            message, status_code=400, code="INVALID_INPUT", details=details
        )


class ValidationError(APIException):
    def __init__(
        self, message: str = "Validation failed", details: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(
            message, status_code=422, code="VALIDATION_ERROR", details=details
        )


class RateLimitError(APIException):
    def __init__(self, message: str = "Rate limit exceeded") -> None:
        super().__init__(message, status_code=429, code="RATE_LIMIT_EXCEEDED")


class ModelNotLoadedException(APIException):
    def __init__(self, message: str = "Model is not loaded") -> None:
        super().__init__(message, status_code=503, code="MODEL_NOT_LOADED")


class DriftError(DarpanException):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=422, code="DRIFT_CALCULATION_ERROR")


class ReflectionError(DarpanException):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=422, code="REFLECTION_ERROR")


class ModelError(DarpanException):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=422, code="MODEL_ERROR")


class TelemetryError(DarpanException):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=500, code="TELEMETRY_ERROR")


class PIIError(DarpanException):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=422, code="PII_ERROR")
