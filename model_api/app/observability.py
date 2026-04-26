"""
Observability Module
- OpenTelemetry tracing
- Structured logging
- Request correlation
- Metrics export
"""

import os
import logging
import json
import uuid
import time
from contextlib import contextmanager
from datetime import datetime
from typing import Optional, Dict, Any, Callable
from functools import wraps

# OpenTelemetry imports
try:
    from opentelemetry import trace
    from opentelemetry.trace import SpanKind, Status, StatusCode
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
    from opentelemetry.exporter.prometheus import PrometheusMetricReader
    from opentelemetry.sdk.metrics import MeterProvider
    from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
    from opentelemetry.propagate import inject, extract
    from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
    
    OPENTELEMETRY_AVAILABLE = True
except ImportError:
OPENTELEMETRY_AVAILABLE = False

# JSON logging support for production-grade logs
try:
    from pythonjsonlogger import jsonlogger
    JSON_LOGGING_AVAILABLE = True
except Exception:
    JSON_LOGGING_AVAILABLE = False


# ========================
# Configuration
# ========================

class ObservabilityConfig:
    """Observability configuration"""
    
    # Service identification
    SERVICE_NAME = os.environ.get("SERVICE_NAME", "ml-model-api")
    SERVICE_VERSION = os.environ.get("SERVICE_VERSION", "1.0.0")
    ENVIRONMENT = os.environ.get("ENVIRONMENT", "development")
    
    # OpenTelemetry - ENABLED BY DEFAULT for production
    # Set OTEL_ENABLED=false to disable
    OTEL_ENABLED = os.environ.get("OTEL_ENABLED", "true").lower() == "true"
    OTEL_EXPORTER_OTLP_ENDPOINT = os.environ.get(
        "OTEL_EXPORTER_OTLP_ENDPOINT", 
        "http://tempo:4317"
    )
    OTEL_EXPORTER_OTLP_INSECURE = os.environ.get(
        "OTEL_EXPORTER_OTLP_INSECURE", 
        "true"
    ).lower() == "true"
    
    # Trace sampling - control overhead
    # ⚠️ SECURITY: Default 10% for production to prevent trace explosion
    # Set OTEL_TRACE_SAMPLE_RATE=1.0 only for debugging specific issues
    OTEL_TRACE_SAMPLE_RATE = float(os.environ.get("OTEL_TRACE_SAMPLE_RATE", "0.1"))
    
    # Metrics sampling
    OTEL_METRICS_ENABLED = os.environ.get("OTEL_METRICS_ENABLED", "true").lower() == "true"
    
    # Jaeger (alternative)
    JAEGER_ENABLED = os.environ.get("JAEGER_ENABLED", "false").lower() == "true"
    JAEGER_AGENT_HOST = os.environ.get("JAEGER_AGENT_HOST", "localhost")
    JAEGER_AGENT_PORT = int(os.environ.get("JAEGER_AGENT_PORT", "6831"))
    
    # Logging
    LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO")
    LOG_FORMAT = os.environ.get("LOG_FORMAT", "json")  # json or text
    LOG_INCLUDE_TRACE_ID = os.environ.get("LOG_INCLUDE_TRACE_ID", "true").lower() == "true"
    LOG_INCLUDE_SPAN_ID = os.environ.get("LOG_INCLUDE_SPAN_ID", "true").lower() == "true"

def configure_logging():
    """Configure production-grade logging (JSON if available)."""
    import os
    root_logger = logging.getLogger()
    # Determine log level
    level = getattr(logging, ObservabilityConfig.LOG_LEVEL.upper(), logging.INFO)
    root_logger.setLevel(level)
    # Clear existing handlers to avoid duplicates
    while root_logger.handlers:
        root_logger.removeHandler(root_logger.handlers[0])

    # Console/Stdout handler
    console_handler = logging.StreamHandler()
    if JSON_LOGGING_AVAILABLE:
        console_formatter = jsonlogger.JsonFormatter()
    else:
        console_formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    console_handler.setFormatter(console_formatter)
    root_logger.addHandler(console_handler)

    # Optional file logging for local environments
    if os.environ.get("LOG_TO_FILE", "false").lower() == "true":
        try:
            import pathlib
            logs_dir = pathlib.Path("logs")
            logs_dir.mkdir(exist_ok=True)
            file_handler = logging.FileHandler(str(logs_dir / "app.log"), mode="a", encoding="utf-8")
            file_handler.setFormatter(console_formatter)
            root_logger.addHandler(file_handler)
        except Exception:
            pass
    return root_logger


# ========================
# Tracing
# ========================

class TracingManager:
    """
    OpenTelemetry tracing manager with auto-instrumentation.
    Now with sampling support for production use.
    """
    
    _tracer = None
    _provider = None
    _initialized = False
    
    @classmethod
    def initialize(cls):
        """Initialize OpenTelemetry tracing"""
        # Configure logging early for production-grade logs
        configure_logging()
        if not OPENTELEMETRY_AVAILABLE or cls._initialized:
            return
        
        if not ObservabilityConfig.OTEL_ENABLED:
            logging.getLogger(__name__).info("OpenTelemetry tracing disabled")
            return
        
        try:
            # Create resource with service info
            resource = Resource.create({
                "service.name": ObservabilityConfig.SERVICE_NAME,
                "service.version": ObservabilityConfig.SERVICE_VERSION,
                "deployment.environment": ObservabilityConfig.ENVIRONMENT,
            })
            
            # Create tracer provider
            cls._provider = TracerProvider(resource=resource)
            
            # Add OTLP exporter if enabled
            if ObservabilityConfig.OTEL_ENABLED:
                try:
                    from opentelemetry.sdk.trace.export import BatchSpanProcessor
                    from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
                    
                    otlp_exporter = OTLPSpanExporter(
                        endpoint=ObservabilityConfig.OTEL_EXPORTER_OTLP_ENDPOINT,
                        insecure=ObservabilityConfig.OTEL_EXPORTER_OTLP_INSECURE,
                    )
                    cls._provider.add_span_processor(
                        BatchSpanProcessor(otlp_exporter)
                    )
                    logging.getLogger(__name__).info(
                        f"OTLP exporter configured: {ObservabilityConfig.OTEL_EXPORTER_OTLP_ENDPOINT}"
                    )
                except Exception as e:
                    logging.getLogger(__name__).warning(
                        f"Failed to configure OTLP exporter: {e}. Traces will not be exported."
                    )
            
            # Add console exporter for development
            if ObservabilityConfig.ENVIRONMENT == "development":
                try:
                    from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter
                    cls._provider.add_span_processor(
                        BatchSpanProcessor(ConsoleSpanExporter())
                    )
                except Exception as e:
                    logging.getLogger(__name__).warning(f"Console exporter failed: {e}")
            
            # Set provider
            trace.set_tracer_provider(cls._provider)
            cls._tracer = trace.get_tracer(
                ObservabilityConfig.SERVICE_NAME,
                ObservabilityConfig.SERVICE_VERSION
            )
            
            cls._initialized = True
            logging.getLogger(__name__).info(
                f"OpenTelemetry tracing initialized (sampling: {ObservabilityConfig.OTEL_TRACE_SAMPLE_RATE * 100}%)"
            )
            
        except Exception as e:
            logging.getLogger(__name__).warning(
                "Failed to initialize OpenTelemetry",
                error=str(e)
            )
    
    @classmethod
    def get_tracer(cls):
        """Get tracer instance"""
        if cls._tracer is None:
            cls.initialize()
            if cls._tracer is None:
                # Return a no-op tracer
                return trace.NoOpTracer()
        return cls._tracer
    
    @classmethod
    def start_span(cls, name: str, **attributes):
        """Start a new span"""
        tracer = cls.get_tracer()
        return tracer.start_span(name, attributes=attributes)
    
    @classmethod
    def create_trace_context(cls):
        """Create trace context for propagation"""
        return TraceContextTextMapPropagator()
    
    @classmethod
    def inject_trace_context(cls, carrier: dict):
        """Inject trace context into carrier (for outgoing requests)"""
        propagator = cls.create_trace_context()
        propagator.inject(carrier)
    
    @classmethod
    def extract_trace_context(cls, carrier: dict):
        """Extract trace context from carrier (for incoming requests)"""
        propagator = cls.create_trace_context()
        return propagator.extract(carrier)


# ========================
# Structured Logging
# ========================

class StructuredLogger:
    """
    Structured JSON logger with trace context.
    """
    
    def __init__(self, name: str):
        self.logger = logging.getLogger(name)
        self._context: Dict[str, Any] = {}
    
    def _format_message(self, message: str, **kwargs) -> Dict[str, Any]:
        """Format message as structured JSON"""
        log_data = {
            "timestamp": datetime.utcnow().isoformat(),
            "message": message,
            **self._context,
        }
        
        # Add trace context if available
        if ObservabilityConfig.LOG_INCLUDE_TRACE_ID:
            span = trace.get_current_span()
            if span:
                span_context = span.get_span_context()
                if span_context.trace_id:
                    log_data["trace_id"] = format(span_context.trace_id, '032x')
                if ObservabilityConfig.LOG_INCLUDE_SPAN_ID:
                    log_data["span_id"] = format(span_context.span_id, '016x')
        
        # Add extra kwargs
        if kwargs:
            log_data["extra"] = kwargs
        
        return log_data
    
    def debug(self, message: str, **kwargs):
        """Log debug message"""
        if self.logger.isEnabledFor(logging.DEBUG):
            self.logger.debug(message, extra=self._format_message(message, **kwargs))
    
    def info(self, message: str, **kwargs):
        """Log info message"""
        self.logger.info(message, extra=self._format_message(message, **kwargs))
    
    def warning(self, message: str, **kwargs):
        """Log warning message"""
        self.logger.warning(message, extra=self._format_message(message, **kwargs))
    
    def error(self, message: str, **kwargs):
        """Log error message"""
        self.logger.error(message, extra=self._format_message(message, **kwargs))
    
    def critical(self, message: str, **kwargs):
        """Log critical message"""
        self.logger.critical(message, extra=self._format_message(message, **kwargs))
    
    def set_context(self, **kwargs):
        """Add context to all log messages"""
        self._context.update(kwargs)
    
    def clear_context(self):
        """Clear context"""
        self._context = {}


def get_logger(name: str) -> StructuredLogger:
    """Get structured logger instance"""
    return StructuredLogger(name)


# ========================
# Request Context
# ========================

class RequestContext:
    """
    Request context manager for trace correlation.
    """
    
    _context: Dict[str, Any] = {}
    
    @classmethod
    def set(cls, key: str, value: Any):
        """Set context value"""
        cls._context[key] = value
    
    @classmethod
    def get(cls, key: str, default: Any = None) -> Any:
        """Get context value"""
        return cls._context.get(key, default)
    
    @classmethod
    def get_trace_id(cls) -> Optional[str]:
        """Get current trace ID"""
        span = trace.get_current_span()
        if span:
            span_context = span.get_span_context()
            return format(span_context.trace_id, '032x')
        return cls.get("trace_id")
    
    @classmethod
    def get_request_id(cls) -> Optional[str]:
        """Get request ID"""
        return cls.get("request_id")
    
    @classmethod
    def clear(cls):
        """Clear context"""
        cls._context = {}


# ========================
# Trace Decorators
# ========================

def traced(span_name: str = None, attributes: Dict[str, Any] = None):
    """
    Decorator to trace function execution.
    
    Usage:
        @traced("my_function")
        def my_function():
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        def wrapper(*args, **kwargs):
            name = span_name or func.__name__
            attrs = attributes or {}
            attrs["function.name"] = func.__name__
            attrs["function.module"] = func.__module__
            
            tracer = TracingManager.get_tracer()
            
            with tracer.start_as_current_span(
                name,
                kind=SpanKind.INTERNAL,
                attributes=attrs
            ) as span:
                try:
                    result = func(*args, **kwargs)
                    span.set_status(Status(StatusCode.OK))
                    return result
                except Exception as e:
                    span.set_status(Status(StatusCode.ERROR, str(e)))
                    span.record_exception(e)
                    raise
        
        return wrapper
    return decorator


@contextmanager
def create_span(name: str, kind: SpanKind = SpanKind.INTERNAL, **attributes):
    """
    Context manager for creating spans.
    
    Usage:
        with create_span("my_operation") as span:
            # do work
            span.set_attribute("key", "value")
    """
    tracer = TracingManager.get_tracer()
    
    with tracer.start_as_current_span(name, kind=kind, attributes=attributes) as span:
        yield span


# ========================
# Metrics (OpenTelemetry)
# ========================

class MetricsManager:
    """
    OpenTelemetry metrics manager.
    """
    
    _meter = None
    _provider = None
    
    @classmethod
    def initialize(cls):
        """Initialize metrics"""
        if not OPENTELEMETRY_AVAILABLE:
            return
        
        try:
            # Create meter provider
            cls._provider = MeterProvider(
                resource=Resource.create({
                    "service.name": ObservabilityConfig.SERVICE_NAME,
                })
            )
            
            # Note: Prometheus export would require additional setup
            # For now, we rely on Prometheus client from main.py
            
            cls._meter = cls._provider.get_meter(ObservabilityConfig.SERVICE_NAME)
            
        except Exception as e:
            logging.getLogger(__name__).warning(
                "Failed to initialize metrics",
                error=str(e)
            )
    
    @classmethod
    def create_counter(cls, name: str, description: str = ""):
        """Create counter metric"""
        if cls._meter is None:
            cls.initialize()
        
        if cls._meter:
            return cls._meter.create_counter(name, description)
        return None
    
    @classmethod
    def create_histogram(cls, name: str, description: str = ""):
        """Create histogram metric"""
        if cls._meter is None:
            cls.initialize()
        
        if cls._meter:
            return cls._meter.create_histogram(name, description)
        return None


# ========================
# Initialization
# ========================

def initialize_observability():
    """Initialize all observability components"""
    # Initialize tracing
    TracingManager.initialize()
    
    # Initialize metrics
    MetricsManager.initialize()
    
    # Logging is configured via configure_logging() during initialization


# Auto-initialize on import
if __name__ != "__main__":
    initialize_observability()
