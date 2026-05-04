import logging
import sys
from typing import Optional
from datetime import datetime


LOG_FORMAT = "%(asctime)s | %(levelname)-8s | %(name)s | %(message)s"
JSON_FORMAT = '{"time": "%(asctime)s", "level": "%(levelname)s", "logger": "%(name)s", "message": "%(message)s"}'


def setup_logging(
    level: str = "INFO",
    format: str = "text",
    output: str = "stdout",
) -> logging.Logger:
    """Setup application logging."""
    log_level = getattr(logging, level.upper(), logging.INFO)
    
    if format == "json":
        formatter = logging.Formatter(JSON_FORMAT)
    else:
        formatter = logging.Formatter(LOG_FORMAT)
    
    if output == "stdout":
        handler = logging.StreamHandler(sys.stdout)
    else:
        handler = logging.FileHandler(output)
    
    handler.setFormatter(formatter)
    
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    
    return root_logger


class StructuredLogger:
    """Structured logger with context."""
    
    def __init__(self, name: str):
        self.logger = logging.getLogger(name)
        self.context: dict = {}
    
    def set_context(self, **kwargs) -> None:
        self.context.update(kwargs)
    
    def clear_context(self) -> None:
        self.context.clear()
    
    def _format_message(self, message: str, extra: dict = None) -> str:
        ctx = {**self.context, **(extra or {})}
        if ctx:
            ctx_str = " ".join(f"{k}={v}" for k, v in ctx.items())
            return f"{message} | {ctx_str}"
        return message
    
    def debug(self, message: str, **kwargs) -> None:
        self.logger.debug(self._format_message(message, kwargs))
    
    def info(self, message: str, **kwargs) -> None:
        self.logger.info(self._format_message(message, kwargs))
    
    def warning(self, message: str, **kwargs) -> None:
        self.logger.warning(self._format_message(message, kwargs))
    
    def error(self, message: str, **kwargs) -> None:
        self.logger.error(self._format_message(message, kwargs))
    
    def critical(self, message: str, **kwargs) -> None:
        self.logger.critical(self._format_message(message, kwargs))
    
    def exception(self, message: str, **kwargs) -> None:
        self.logger.exception(self._format_message(message, kwargs))


class RequestLogger:
    """Logger for HTTP requests."""
    
    def __init__(self, logger: logging.Logger):
        self.logger = logger
    
    def log_request(
        self,
        method: str,
        path: str,
        status: int,
        duration_ms: float,
        user: Optional[str] = None,
    ) -> None:
        level = logging.ERROR if status >= 500 else logging.INFO
        self.logger.log(
            level,
            f"{method} {path} {status} {duration_ms:.2f}ms" +
            (f" user={user}" if user else "")
        )


def get_logger(name: str) -> StructuredLogger:
    """Get a structured logger."""
    return StructuredLogger(name)


def log_function_call(func):
    """Decorator to log function calls."""
    def wrapper(*args, **kwargs):
        logger = logging.getLogger(func.__module__)
        logger.debug(f"Calling {func.__name__} with args={args}, kwargs={kwargs}")
        try:
            result = func(*args, **kwargs)
            logger.debug(f"{func.__name__} completed")
            return result
        except Exception as e:
            logger.error(f"{func.__name__} failed: {e}")
            raise
    return wrapper


def log_async_function_call(func):
    """Decorator to log async function calls."""
    async def wrapper(*args, **kwargs):
        logger = logging.getLogger(func.__module__)
        logger.debug(f"Calling {func.__name__} with args={args}, kwargs={kwargs}")
        try:
            result = await func(*args, **kwargs)
            logger.debug(f"{func.__name__} completed")
            return result
        except Exception as e:
            logger.error(f"{func.__name__} failed: {e}")
            raise
    return wrapper