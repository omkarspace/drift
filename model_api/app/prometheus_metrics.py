"""
Additional Prometheus metrics for business and operational monitoring.
"""

from prometheus_client import Counter, Gauge, Histogram, Info


# ========================
# Request Metrics
# ========================

REQUEST_LATENCY = Histogram(
    'darpan_request_duration_seconds',
    'Request latency in seconds',
    ['method', 'endpoint', 'status'],
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0)
)

REQUEST_COUNT = Counter(
    'darpan_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

REQUEST_ACTIVE = Gauge(
    'darpan_requests_active',
    'Currently active requests'
)


# ========================
# Model Metrics
# ========================

MODEL_PREDICTIONS = Counter(
    'darpan_model_predictions_total',
    'Total predictions made',
    ['model_id', 'outcome']
)

MODEL_INFERENCE_TIME = Histogram(
    'darpan_model_inference_seconds',
    'Model inference time in seconds',
    ['model_id'],
    buckets=(0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0)
)

MODEL_LOAD_TIME = Gauge(
    'darpan_model_load_time_seconds',
    'Time to load model at startup'
)

MODEL_VERSION = Info('darpan_model', 'Model version info')


# ========================
# Business Metrics
# ========================

DRIFT_ALERTS = Counter(
    'darpan_drift_alerts_total',
    'Total drift alerts triggered',
    ['severity', 'feature']
)

REMEDIATION_RUNS = Counter(
    'darpan_remediation_runs_total',
    'Total remediation runs',
    ['trigger', 'status']
)

REMEDIATION_TIME = Histogram(
    'darpan_remediation_duration_seconds',
    'Remediation duration in seconds',
    ['trigger'],
    buckets=(1, 5, 10, 30, 60, 300, 600, 1800)
)


# ========================
# Data Quality Metrics
# ========================

DATA_QUALITY_SCORE = Gauge(
    'darpan_data_quality_score',
    'Current data quality score',
    ['dataset']
)

DATA_MISSING_RATE = Gauge(
    'darpan_data_missing_rate',
    'Missing data rate',
    ['dataset', 'feature']
)

DATA_DUPLICATE_RATE = Gauge(
    'darpan_data_duplicate_rate',
    'Duplicate record rate',
    ['dataset']
)


# ========================
# Security Metrics
# ========================

AUTH_FAILURES = Counter(
    'darpan_auth_failures_total',
    'Authentication failures',
    ['reason']
)

RATE_LIMIT_HITS = Counter(
    'darpan_rate_limit_hits_total',
    'Rate limit hits',
    ['endpoint']
)

RBAC_DENIALS = Counter(
    'darpan_rbac_denials_total',
    'RBAC access denials',
    ['role', 'endpoint']
)


# ========================
# Cache Metrics
# ========================

CACHE_HITS = Counter(
    'darpan_cache_hits_total',
    'Cache hits',
    ['cache']
)

CACHE_MISSES = Counter(
    'darpan_cache_misses_total',
    'Cache misses',
    ['cache']
)

CACHE_SIZE = Gauge(
    'darpan_cache_size',
    'Current cache size',
    ['cache']
)


# ========================
# Queue Metrics (if using Celery)
# ========================

QUEUE_SIZE = Gauge(
    'darpan_queue_size',
    'Current queue size',
    ['queue']
)

TASK_DURATION = Histogram(
    'darpan_task_duration_seconds',
    'Task execution time',
    ['task_name'],
    buckets=(0.1, 0.5, 1, 5, 10, 30, 60, 300)
)


def track_request(method: str, endpoint: str, status: int):
    """Track a request."""
    REQUEST_COUNT.labels(method=method, endpoint=endpoint, status=str(status)).inc()


def track_latency(method: str, endpoint: str, status: int, duration: float):
    """Track request latency."""
    REQUEST_LATENCY.labels(method=method, endpoint=endpoint, status=str(status)).observe(duration)


def track_prediction(model_id: str, outcome: str):
    """Track a prediction."""
    MODEL_PREDICTIONS.labels(model_id=model_id, outcome=outcome).inc()


def track_cache_hit(cache: str):
    """Track cache hit."""
    CACHE_HITS.labels(cache=cache).inc()


def track_cache_miss(cache: str):
    """Track cache miss."""
    CACHE_MISSES.labels(cache=cache).inc()


def get_cache_hit_rate(cache: str) -> float:
    """Calculate cache hit rate."""
    hits = CACHE_HITS.labels(cache=cache)._value.get()
    misses = CACHE_MISSES.labels(cache=cache)._value.get()
    total = hits + misses
    return hits / total if total > 0 else 0.0