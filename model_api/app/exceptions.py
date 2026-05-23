"""
Custom exceptions for Darpan API.
"""


class DarpanException(Exception):
    """Base exception for Darpan."""
    pass


class APIException(DarpanException):
    """API error with status code."""
    def __init__(self, message: str, status_code: int = 500):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class AuthenticationError(APIException):
    """Authentication failed."""
    def __init__(self, message: str = "Authentication failed"):
        super().__init__(message, status_code=401)


class AuthorizationError(APIException):
    """Authorization failed."""
    def __init__(self, message: str = "Not authorized"):
        super().__init__(message, status_code=403)


class NotFoundError(APIException):
    """Resource not found."""
    def __init__(self, resource: str = "Resource"):
        super().__init__(f"{resource} not found", status_code=404)


class InvalidInputException(APIException):
    """Invalid input data exception."""
    def __init__(self, message: str = "Invalid input"):
        super().__init__(message, status_code=400)


class ModelNotLoadedException(APIException):
    """Model not loaded exception."""
    def __init__(self, message: str = "Model not loaded"):
        super().__init__(message, status_code=503)


class ValidationError(APIException):
    """Input validation failed."""
    def __init__(self, message: str):
        super().__init__(message, status_code=422)


class RateLimitError(APIException):
    """Rate limit exceeded."""
    def __init__(self, message: str = "Rate limit exceeded"):
        super().__init__(message, status_code=429)


class DriftError(DarpanException):
    """Drift calculation error."""
    pass


class ReflectionError(DarpanException):
    """Reflection logging error."""
    pass


class ModelError(DarpanException):
    """Model operation error."""
    pass


class TelemetryError(DarpanException):
    """Telemetry error."""
    pass


class PIIError(DarpanException):
    """PII processing error."""
    pass


# Error codes for client handling
ERROR_CODES = {
    "AUTH_001": "Invalid API key",
    "AUTH_002": "API key expired",
    "AUTH_003": "Missing API key",
    "AUTH_004": "Insufficient permissions",
    "MODEL_001": "Model not found",
    "MODEL_002": "Model already exists",
    "MODEL_003": "Invalid model configuration",
    "REFLECTION_001": "Invalid reflection data",
    "REFLECTION_002": "Reflection quota exceeded",
    "DRIFT_001": "Insufficient data for drift calculation",
    "DRIFT_002": "Drift calculation timeout",
    "ALERT_001": "Alert not found",
    "ALERT_002": "Invalid alert configuration",
    "RATE_001": "Rate limit exceeded",
    "RATE_002": "Daily quota exceeded",
    "VALIDATION_001": "Invalid input",
    "VALIDATION_002": "Missing required field",
}


def get_error_code(code: str) -> str:
    """Get human-readable error message from code."""
    return ERROR_CODES.get(code, "Unknown error")


def format_error_response(error: Exception) -> dict:
    """Format exception as JSON error response."""
    if isinstance(error, APIException):
        return {
            "error": error.message,
            "status_code": error.status_code,
            "type": error.__class__.__name__
        }
    
    return {
        "error": str(error),
        "status_code": 500,
        "type": "InternalError"
    }