"""
OpenTelemetry Integration for Darpan SDK.

This module provides OpenTelemetry tracing following semantic conventions,
ensuring enterprise-level compatibility and preventing vendor lock-in.

Usage:
    from darpan_sdk.telemetry import configure_telemetry
    
    configure_telemetry(
        service_name="my-model",
        otel_endpoint="http://localhost:4317",
        otel_protocol="grpc"
    )
    
    # All operations now automatically traced

Or enable via init():
    import darpan
    darpan.init(
        api_url="http://localhost:8000",
        model_id="my-model",
        otel_enabled=True,
        otel_endpoint="http://localhost:4317"
    )
"""

import os
import time
import logging
from typing import Optional, Dict, Any
from functools import wraps

logger = logging.getLogger(__name__)

# Try to import OpenTelemetry
OTEL_AVAILABLE = False
try:
    from opentelemetry import trace, metrics
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import BatchSpanProcessor
    from opentelemetry.sdk.metrics import MeterProvider
    from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
    from opentelemetry.sdk.resources import Resource, SERVICE_NAME
    from opentelemetry.trace import Status, StatusCode, SpanKind
    OTEL_AVAILABLE = True
except ImportError:
    # Define dummy classes for when OTel is not available
    SpanKind = None
    StatusCode = None
    class Status:
        OK = "ok"
        ERROR = "error"
    
    logger.warning("OpenTelemetry not installed. Run: pip install opentelemetry-sdk opentelemetry-api")


class DarpanTelemetry:
    """
    OpenTelemetry integration for Darpan SDK.
    
    Provides:
    - Distributed tracing for all SDK operations
    - Metrics export for Prometheus-compatible backends
    - Semantic conventions for enterprise compatibility
    """
    
    _instance = None
    _initialized = False
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if DarpanTelemetry._initialized:
            return
            
        self.tracer = None
        self.meter = None
        self.provider = None
        self._setup = False
        
        DarpanTelemetry._initialized = True
    
    def configure(
        self,
        service_name: str = "darpan-sdk",
        otel_endpoint: Optional[str] = None,
        otel_protocol: str = "grpc",
        export_interval: int = 5000,
        sample_rate: float = 1.0,
    ):
        """
        Configure OpenTelemetry.
        
        Args:
            service_name: Name of the service for telemetry
            otel_endpoint: OTel collector endpoint (e.g., http://localhost:4317)
            otel_protocol: "grpc" or "http"
            export_interval: Export interval in milliseconds
            sample_rate: Trace sample rate (0.0-1.0)
        """
        if not OTEL_AVAILABLE:
            logger.warning("OpenTelemetry not available. Install with:\n"
                         "pip install opentelemetry-sdk opentelemetry-api "
                         "opentelemetry-exporter-otlp")
            return
        
        # Use dummy values if SpanKind is not available
        internal_kind = SpanKind.INTERNAL if SpanKind else 0
        client_kind = SpanKind.CLIENT if SpanKind else 1
        
        try:
            # Create resource with semantic conventions
            resource = Resource.create({
                SERVICE_NAME: service_name,
                "deployment.environment": os.environ.get("ENVIRONMENT", "development"),
                "service.version": os.environ.get("VERSION", "0.3.0"),
            })
            
            # Setup tracer provider
            self.provider = TracerProvider(resource=resource)
            
            # Configure exporter
            if otel_endpoint:
                if otel_protocol == "grpc":
                    exporter = OTLPSpanExporter(endpoint=otel_endpoint)
                else:
                    from opentelemetry.exporter.otlp.proto.http.trace.exporter import OTLPSpanExporter
                    exporter = OTLPSpanExporter(endpoint=otel_endpoint)
                
                span_processor = BatchSpanProcessor(exporter)
                self.provider.add_span_processor(span_processor)
            
            trace.set_tracer_provider(self.provider)
            self.tracer = trace.get_tracer(service_name)
            
            # Setup metrics
            if otel_endpoint:
                try:
                    if otel_protocol == "grpc":
                        metric_exporter = OTLPMetricExporter(endpoint=otel_endpoint)
                    else:
                        from opentelemetry.exporter.otlp.proto.http.metric.exporter import OTLPMetricExporter
                        metric_exporter = OTLPMetricExporter(endpoint=otel_endpoint)
                    
                    metric_reader = PeriodicExportingMetricReader(metric_exporter)
                    metric_provider = MeterProvider(resource=resource, metric_readers=[metric_reader])
                    metrics.set_meter_provider(metric_provider)
                    self.meter = metrics.get_meter(service_name)
                except Exception as e:
                    logger.warning(f"Could not setup metrics: {e}")
            
            self._setup = True
            logger.info(f"OpenTelemetry configured: endpoint={otel_endpoint}, protocol={otel_protocol}")
            
        except Exception as e:
            logger.error(f"Failed to configure OpenTelemetry: {e}")
    
    def start_span(
        self,
        name: str,
        kind: int = 0,  # 0 = INTERNAL, 1 = CLIENT
        attributes: Optional[Dict[str, Any]] = None
    ):
        """
        Start a new span.
        
        Args:
            name: Span name
            kind: Span kind (0=INTERNAL, 1=CLIENT, 2=SERVER)
            attributes: Span attributes
        
        Returns:
            Context manager for span
        """
        if not self._setup or not self.tracer:
            return SpanContextManager(None)
        
        # Use actual SpanKind if available, otherwise use integer
        span_kind = SpanKind(kind) if SpanKind else kind
        
        return self.tracer.start_as_current_span(
            name,
            kind=span_kind,
            attributes=attributes or {}
        )
    
    def record_reflection(
        self,
        model_id: str,
        latency_ms: float,
        success: bool = True
    ):
        """Record a reflection as a span."""
        if not self._setup:
            return
        
        with self.start_span(
            f"darpan.reflection",
            kind=SpanKind.CLIENT,
            attributes={
                "model.id": model_id,
                "model.type": "sklearn",
                "model.operation": "predict",
                "model.latency_ms": latency_ms,
                "model.success": success,
            }
        ) as span:
            if not success:
                span.set_status(Status(StatusCode.ERROR))
    
    def record_llm(
        self,
        provider: str,
        model: str,
        prompt_tokens: int,
        completion_tokens: int,
        latency_ms: float,
    ):
        """Record an LLM call as a span."""
        if not self._setup:
            return
        
        total_tokens = prompt_tokens + completion_tokens
        with self.start_span(
            f"llm.{provider}.completion",
            kind=SpanKind.CLIENT,
            attributes={
                "llm.system": provider,
                "llm.model": model,
                "llm.prompt_tokens": prompt_tokens,
                "llm.completion_tokens": completion_tokens,
                "llm.total_tokens": total_tokens,
                "llm.latency_ms": latency_ms,
            }
        ) as span:
            span.set_attribute("llm.usage.total", total_tokens)
    
    def record_drift_detection(
        self,
        model_id: str,
        drift_score: float,
        features_analyzed: int,
    ):
        """Record drift detection as a span."""
        if not self._setup:
            return
        
        with self.start_span(
            f"darpan.drift.detection",
            kind=SpanKind.INTERNAL,
            attributes={
                "model.id": model_id,
                "drift.score": drift_score,
                "drift.features_analyzed": features_analyzed,
                "drift.severity": "critical" if drift_score > 0.3 else "warning" if drift_score > 0.1 else "none",
            }
        ) as span:
            pass


class SpanContextManager:
    """Dummy context manager when OTel is not available."""
    
    def __init__(self, span):
        self._span = span
    
    def __enter__(self):
        return self
    
    def __exit__(self, *args):
        pass


# Global instance
_telemetry = None


def get_telemetry() -> DarpanTelemetry:
    """Get the global telemetry instance."""
    global _telemetry
    if _telemetry is None:
        _telemetry = DarpanTelemetry()
    return _telemetry


def configure_telemetry(
    service_name: str = "darpan-sdk",
    otel_endpoint: Optional[str] = None,
    otel_protocol: str = "grpc",
    **kwargs
):
    """Convenience function to configure telemetry."""
    telemetry = get_telemetry()
    telemetry.configure(
        service_name=service_name,
        otel_endpoint=otel_endpoint,
        otel_protocol=otel_protocol,
        **kwargs
    )


def traced(model_id: str, operation: str = "predict"):
    """
    Decorator to add OTel tracing to functions.
    
    Usage:
        @traced("churn-model", "predict")
        def predict(features):
            return model.predict(features)
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            telemetry = get_telemetry()
            start_time = time.time()
            success = True
            
            try:
                result = func(*args, **kwargs)
                return result
            except Exception as e:
                success = False
                raise
            finally:
                latency_ms = (time.time() - start_time) * 1000
                try:
                    telemetry.record_reflection(
                        model_id=model_id,
                        latency_ms=latency_ms,
                        success=success
                    )
                except Exception:
                    pass  # Don't break on telemetry errors
        
        return wrapper
    return decorator


# Semantic convention attributes
class SemanticConventions:
    """Standard attribute keys following OTel semantic conventions."""
    
    # Model attributes
    MODEL_ID = "model.id"
    MODEL_NAME = "model.name"
    MODEL_TYPE = "model.type"
    MODEL_OPERATION = "model.operation"
    MODEL_LATENCY_MS = "model.latency_ms"
    MODEL_SUCCESS = "model.success"
    
    # LLM attributes
    LLM_SYSTEM = "llm.system"
    LLM_MODEL = "llm.model"
    LLM_PROMPT_TOKENS = "llm.prompt_tokens"
    LLM_COMPLETION_TOKENS = "llm.completion_tokens"
    LLM_TOTAL_TOKENS = "llm.total_tokens"
    LLM_LATENCY_MS = "llm.latency_ms"
    
    # Drift attributes
    DRIFT_SCORE = "drift.score"
    DRIFT_FEATURES_ANALYZED = "drift.features_analyzed"
    DRIFT_SEVERITY = "drift.severity"
    
    # Database attributes
    DB_SYSTEM = "db.system"
    DB_OPERATION = "db.operation"
    DB_NAME = "db.name"