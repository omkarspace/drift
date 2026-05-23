# The Input (The "Magic" SDK)

The darpan-sdk provides zero-config instrumentation, edge PII scrubbing, and OpenTelemetry compatibility.

## 1. Zero-Config Instrumentation

Use monkey-patching for libraries like Scikit-learn, PyTorch, and OpenAI so users only need `darpan.init()`.

### Quick Start

```python
# Single line to enable full monitoring
import darpan

darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model"
)

# That's it! All model calls are now monitored
# No code changes needed
```

### Auto-Patching Supported Libraries

```python
# darpan patches these automatically on init()
SUPPORTED_LIBRARIES = [
    "sklearn",
    "xgboost",
    "lightgbm",
    "torch",
    "tensorflow",
    "transformers",
    "openai",
    "anthropic",
    "langchain",
    "llama_index"
]
```

### Monkey-Patching Implementation

```python
# sdk/darpan/patcher.py

def patch_sklearn():
    """Monkey-patch sklearn models for auto-monitoring"""
    from sklearn.base import BaseEstimator
    
    original_predict = BaseEstimator.predict
    
    def monitored_predict(self, X, **kwargs):
        # 1. Capture input
        features = self._darpan_extract_features(X)
        
        # 2. Call original predict
        start = time.time()
        result = original_predict(self, X, **kwargs)
        latency_ms = (time.time() - start) * 1000
        
        # 3. Log to Darpan (async, non-blocking)
        darpan_mirror.log_reflection(
            features=features,
            prediction=int(result[0]) if hasattr(result, '__getitem__') else int(result),
            metadata={"latency_ms": latency_ms, "model_name": self.__class__.__name__}
        )
        
        return result
    
    BaseEstimator.predict = monitored_predict

def patch_openai():
    """Monkey-patch OpenAI client for LLM monitoring"""
    import openai
    
    original_create = openai.ChatCompletion.create
    
    @wraps(original_create)
    def monitored_create(*args, **kwargs):
        # Extract prompt
        prompt = kwargs.get('messages', args[1] if len(args) > 1 else [])
        
        # Call original
        start = time.time()
        response = original_create(*args, **kwargs)
        latency_ms = (time.time() - start) * 1000
        
        # Extract response
        completion = response.choices[0].message.content
        
        # Log reflexive prompt
        darpan_mirror.log_reflexive_prompt(
            prompt=str(prompt),
            response=completion,
            provider="openai",
            prompt_tokens=response.usage.prompt_tokens,
            completion_tokens=response.usage.completion_tokens,
            latency_ms=latency_ms,
            cost_usd=None,
        )
        
        return response
    
    openai.ChatCompletion.create = monitored_create
```

### Initialization

```python
# sdk/darpan/__init__.py

def init(api_url: str, model_id: str, **options):
    """
    Initialize Darpan with zero configuration.
    Automatically patches supported libraries.
    """
    global darpan_mirror
    
    # Create mirror instance
    darpan_mirror = DarpanMirror(
        api_url=api_url,
        model_id=model_id,
        **options
    )
    
    # Auto-patch libraries
    if options.get('auto_patch', True):
        _auto_patch()
    
    return darpan_mirror

def _auto_patch():
    """Patch all supported libraries"""
    libraries = [
        ('sklearn', patch_sklearn),
        ('torch', patch_torch),
        ('openai', patch_openai),
        ('xgboost', patch_xgboost),
    ]
    
    for lib_name, patch_func in libraries:
        try:
            patch_func()
            logger.info(f"Patched {lib_name}")
        except ImportError:
            pass  # Library not installed, skip
```

### Usage Examples

```python
# sklearn - Zero config
import darpan
darpan.init(api_url="http://localhost:8000", model_id="churn")

from sklearn.linear_model import LogisticRegression
model = LogisticRegression()
model.fit(X_train, y_train)

# Predictions are automatically monitored!
predictions = model.predict(X_test)  # Tracked automatically

# PyTorch - Zero config
import darpan
darpan.init(api_url="http://localhost:8000", model_id="nlp")

import torch
model = torch.nn.Linear(10, 2)
output = model(input)  # Automatically monitored

# OpenAI - Zero config
import darpan
darpan.init(api_url="http://localhost:8000", model_id="gpt4")

import openai
response = openai.ChatCompletion.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Hello"}]
)  # Automatically monitored
```

### Configuration Options

```python
darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    
    # Patch control
    auto_patch=True,           # Auto-patch supported libraries
    patch_blacklist=[],       # Libraries to skip
    
    # Monitoring options
    track_inputs=True,        # Log feature inputs
    track_outputs=True,      # Log predictions
    track_latency=True,      # Log inference time
    sample_rate=1.0,         # Sample rate (0.0-1.0)
    
    # PII
    pii_scrubbing=True,      # Enable PII filtering
    
    # Performance
    async_mode=True,         # Non-blocking
    batch_size=50,          # Batch size
)
```

## 2. Edge PII Scrubbing

Filter sensitive data (Emails, SSNs) locally within the SDK before it ever leaves the client's infrastructure.

### Why Edge PII Scrubbing?

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Client     │     │   Darpan    │     │   API       │
│  Environment│     │   SDK       │     │   Server    │
│             │     │  (filters)  │     │             │
│ email:      │────▶│ PII scrub   │────▶│ email:      │
│ john@...    │     │  → [REDACT] │     │ [REDACTED]  │
└─────────────┘     └─────────────┘     └─────────────┘
     LOCAL               LOCAL              SERVER
   (raw data)      (filtered here)     (never sees PII)
```

### PII Patterns

```python
# sdk/darpan/pii/patterns.py

PII_PATTERNS = {
    "email": r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
    "phone": r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b',
    "ssn": r'\b\d{3}-\d{2}-\d{4}\b',
    "credit_card": r'\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b',
    "ip_address": r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b',
    "date_of_birth": r'\b\d{2}/\d{2}/\d{4}\b',
    "passport": r'\b[A-Z]{1,2}\d{6,9}\b',
    "driver_license": r'\b[A-Z]{1,2}\d{5,8}\b',
}

class PIIScrubber:
    def __init__(self, custom_patterns=None, replacement="[REDACTED]"):
        self.patterns = {**PII_PATTERNS, **(custom_patterns or {})}
        self.replacement = replacement
        self._compiled = {
            name: re.compile(pattern, re.IGNORECASE)
            for name, pattern in self.patterns.items()
        }
    
    def scrub(self, text: str) -> str:
        """Scrub PII from text"""
        result = text
        for name, regex in self._compiled.items():
            result = regex.sub(self.replacement, result)
        return result
    
    def scrub_dict(self, data: dict) -> dict:
        """Recursively scrub dictionary"""
        scrubbed = {}
        for key, value in data.items():
            if isinstance(value, str):
                scrubbed[key] = self.scrub(value)
            elif isinstance(value, dict):
                scrubbed[key] = self.scrub_dict(value)
            elif isinstance(value, list):
                scrubbed[key] = [self.scrub(v) if isinstance(v, str) else v for v in value]
            else:
                scrubbed[key] = value
        return scrubbed
    
    def scrub_features(self, features: dict) -> dict:
        """Scrub feature values"""
        return self.scrub_dict(features)
```

### Scrubbing in SDK

```python
# sdk/darpan/mirror.py

class DarpanMirror:
    def __init__(self, ..., pii_scrubbing=True, pii_custom_patterns=None):
        self.pii_enabled = pii_scrubbing
        self.pii_scrubber = PIIScrubber(
            custom_patterns=pii_custom_patterns
        ) if pii_scrubbing else None
    
    def log_reflection(self, features, prediction, **kwargs):
        """Log reflection with PII scrubbing"""
        # Scrub features BEFORE sending anywhere
        if self.pii_enabled and self.pii_scrubber:
            features = self.pii_scrubber.scrub_features(features)
        
        # Now send to API (PII never leaves local)
        self._send_reflection(features, prediction, **kwargs)
    
    def log_reflexive_prompt(self, prompt, response, **kwargs):
        """Log LLM reflexive prompt with PII scrubbing"""
        if self.pii_enabled and self.pii_scrubber:
            prompt = self.pii_scrubber.scrub(prompt)
            response = self.pii_scrubber.scrub(response)

        self._send_reflexive_prompt(prompt, response, **kwargs)
```

### Custom PII Rules

```python
# Custom PII configuration via DarpanMirror
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    model_id="my-model",
    pii_scrubbing=True,
    pii_custom_patterns={
        "employee_id": r"EMP\d{6}",
        "project_code": r"PRJ-[A-Z]{3}-\d{4}",
    }
)

# Or via darpan.init()
import darpan
mirror = darpan.init(
    api_url="http://localhost:8000",
    model_id="my-model",
    pii_scrubbing=True,
    pii_custom_patterns={
        "employee_id": r"EMP\d{6}",
    },
)
```

### Compliance Benefits

| Benefit | Description |
|---------|-------------|
| **GDPR** | PII never leaves client environment |
| **SOC2** | Sensitive data filtered before transmission |
| **HIPAA** | PHI can be configured in custom patterns |
| **PCI-DSS** | Credit card patterns included |

## 3. OpenTelemetry Standards

Build using OTel semantic conventions to ensure enterprise-level compatibility and prevent vendor lock-in.

### OpenTelemetry Integration

```python
# sdk/darpan/telemetry.py

from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.grpc.trace.exporter import OTLPSpanExporter
from opentelemetry.trace import Status, StatusCode
from opentelemetry.sdk.resources import Resource

class DarpanTelemetry:
    def __init__(self, service_name="darpan-sdk"):
        # Create resource with semantic conventions
        self.resource = Resource.create({
            "service.name": service_name,
            "service.version": __version__,
            "deployment.environment": "production",
        })
        
        self.provider = TracerProvider(resource=self.resource)
        trace.set_tracer_provider(self.provider)
        
        self.tracer = trace.get_tracer(__name__)
    
    def configure_otlp_exporter(self, endpoint: str):
        """Configure OTLP exporter"""
        exporter = OTLPSpanExporter(endpoint=endpoint)
        processor = BatchSpanProcessor(exporter)
        self.provider.add_span_processor(processor)
    
    def start_span(self, name: str, kind=trace.SpanKind.CLIENT):
        """Start a span with semantic conventions"""
        return self.tracer.start_span(
            name=name,
            kind=kind,
            attributes={
                # Semantic conventions
                "db.system": "postgresql",
                "db.operation": "select",
                "model.name": self.model_id,
                "model.type": "sklearn",
            }
        )
```

### Tracing Decorator

```python
# sdk/darpan/tracing.py

def traced(model_id: str, telemetry: DarpanTelemetry):
    """Decorator to add OTel tracing to functions"""
    def decorator(func):
        def wrapper(*args, **kwargs):
            with telemetry.start_span(f"model.{func.__name__}") as span:
                # Set model attributes
                span.set_attribute("model.id", model_id)
                span.set_attribute("model.name", func.__name__)
                
                # Time the operation
                start = time.time()
                try:
                    result = func(*args, **kwargs)
                    span.set_status(Status(StatusCode.OK))
                    return result
                except Exception as e:
                    span.set_status(Status(StatusCode.ERROR), str(e))
                    span.record_exception(e)
                    raise
                finally:
                    span.set_attribute("duration_ms", (time.time() - start) * 1000)
        
        return wrapper
    return decorator

# Usage
@traced("churn-model", telemetry)
def predict(features):
    return model.predict(features)
```

### Semantic Conventions Used

```python
# Model inference
span.set_attribute("model.id", "churn-model-v1")
span.set_attribute("model.type", "sklearn")
span.set_attribute("model.method", "predict")
span.set_attribute("model.input_features", json.dumps(features))
span.set_attribute("model.output", str(prediction))

# LLM calls
span.set_attribute("llm.system", "openai")
span.set_attribute("llm.model", "gpt-4")
span.set_attribute("llm.prompt_tokens", 100)
span.set_attribute("llm.completion_tokens", 50)
span.set_attribute("llm.latency_ms", 450)

# Database (for ClickHouse)
span.set_attribute("db.system", "clickhouse")
span.set_attribute("db.operation", "insert")
span.set_attribute("db.table", "reflections")
```

### OTel Export Options

```python
# Option 1: OTLP gRPC
telemetry.configure_otlp_exporter("http://localhost:4317")

# Option 2: OTLP HTTP
telemetry.configure_otlp_exporter("http://localhost:4318/v1/traces")

# Option 3: Jaeger
from opentelemetry.exporter.jaeger.thrift import JaegerExporter
jaeger = JaegerExporter(
    agent_host_name="localhost",
    agent_port=6831,
)

# Option 4: Zipkin
from opentelemetry.exporter.zipkin.thrift import ZipkinExporter
zipkin = ZipkinExporter(
    endpoint="http://localhost:9411/api/v2/spans",
)
```

### Enterprise Compatibility

```python
# Configure for any OTel-compatible backend
darpan.init(
    api_url="http://localhost:8000",
    
    # OpenTelemetry
    otel_enabled=True,
    otel_endpoint="http://localhost:4317",  # OTel collector
    otel_protocol="grpc",  # or "http"
    
    # Or use multiple exporters
    exporters=[
        {"type": "otlp", "endpoint": "http://collector:4317"},
        {"type": "prometheus", "endpoint": "http://localhost:9090"},
    ]
)
```

### Metrics with OTel

```python
from opentelemetry import metrics
from opentelemetry.sdk.metrics import Counter, Histogram

# Create meter
meter = metrics.get_meter(__name__)

# Define metrics (following semantic conventions)
reflections_counter = meter.create_counter(
    name="darpan.reflections.total",
    description="Total number of reflections",
    unit="1"
)

latency_histogram = meter.create_histogram(
    name="darpan.model.latency",
    description="Model inference latency",
    unit="ms"
)

# Record metrics
reflections_counter.add(1, {"model.id": "churn", "workspace.id": "ws-1"})
latency_histogram.record(45.2, {"model.id": "churn", "model.type": "sklearn"})
```

### Vendor-Neutral Benefits

| Feature | Benefit |
|---------|---------|
| **OTLP Protocol** | Works with any OTel-compatible backend |
| **Semantic Conventions** | Consistent naming across tools |
| **No Lock-in** | Switch backends without code changes |
| **Enterprise Ready** | Works with Jaeger, Zipkin, Datadog, etc. |

## Summary

| Feature | Implementation |
|---------|----------------|
| Zero-Config | `darpan.init()` auto-patches sklearn, PyTorch, OpenAI |
| Edge PII Scrubbing | Local filtering before data leaves client |
| OpenTelemetry | Full OTel semantic conventions, OTLP export |