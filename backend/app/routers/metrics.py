"""
Prometheus metrics endpoint.
"""

import time
import logging
from collections import defaultdict
from datetime import datetime

from fastapi import APIRouter, Response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/metrics", tags=["Metrics"])


# In-memory metrics (use Redis in production)
_metrics = {
    "requests_total": defaultdict(int),
    "request_duration_seconds": defaultdict(list),
    "reflections_total": defaultdict(int),
    "alerts_total": defaultdict(int),
    "models_total": 0,
    "active_models": 0,
}


def record_request(endpoint: str, duration: float):
    """Record an API request."""
    _metrics["requests_total"][endpoint] += 1
    _metrics["request_duration_seconds"][endpoint].append(duration)
    # Keep only last 1000 durations
    if len(_metrics["request_duration_seconds"][endpoint]) > 1000:
        _metrics["request_duration_seconds"][endpoint] = _metrics[
            "request_duration_seconds"
        ][endpoint][-1000:]


def record_reflection(model_id: str):
    """Record a reflection."""
    _metrics["reflections_total"][model_id] += 1


def record_alert(severity: str):
    """Record an alert."""
    _metrics["alerts_total"][severity] += 1


def update_models(count: int, active: int):
    """Update model counts."""
    _metrics["models_total"] = count
    _metrics["active_models"] = active


def generate_prometheus_metrics() -> str:
    """Generate Prometheus-format metrics."""
    lines = []
    timestamp = int(time.time() * 1000)

    # Request totals
    for endpoint, count in _metrics["requests_total"].items():
        safe_endpoint = endpoint.replace("/", "_").strip("_")
        lines.append(
            f'darpan_requests_total{{endpoint="{safe_endpoint}"}} {count} {timestamp}'
        )

    # Request duration (p50, p95, p99)
    for endpoint, durations in _metrics["request_duration_seconds"].items():
        if durations:
            sorted_durations = sorted(durations)
            p50 = sorted_durations[int(len(sorted_durations) * 0.50)]
            p95 = sorted_durations[int(len(sorted_durations) * 0.95)]
            p99 = sorted_durations[int(len(sorted_durations) * 0.99)]

            safe_endpoint = endpoint.replace("/", "_").strip("_")
            lines.append(
                f'darpan_request_duration_seconds{{endpoint="{safe_endpoint}",quantile="0.5"}} {p50} {timestamp}'
            )
            lines.append(
                f'darpan_request_duration_seconds{{endpoint="{safe_endpoint}",quantile="0.95"}} {p95} {timestamp}'
            )
            lines.append(
                f'darpan_request_duration_seconds{{endpoint="{safe_endpoint}",quantile="0.99"}} {p99} {timestamp}'
            )

    # Reflections
    for model_id, count in _metrics["reflections_total"].items():
        lines.append(
            f'darpan_reflections_total{{model_id="{model_id}"}} {count} {timestamp}'
        )

    lines.append(
        f'darpan_reflections_total {sum(_metrics["reflections_total"].values())} {timestamp}'
    )

    # Alerts
    for severity, count in _metrics["alerts_total"].items():
        lines.append(
            f'darpan_alerts_total{{severity="{severity}"}} {count} {timestamp}'
        )

    lines.append(
        f'darpan_alerts_total {sum(_metrics["alerts_total"].values())} {timestamp}'
    )

    # Models
    lines.append(f'darpan_models_total {_metrics["models_total"]} {timestamp}')
    lines.append(f'darpan_active_models {_metrics["active_models"]} {timestamp}')

    return "\n".join(lines) + "\n"


@router.get("")
async def get_metrics():
    """Get all metrics in Prometheus format."""
    return Response(
        content=generate_prometheus_metrics(), media_type="text/plain; charset=utf-8"
    )


@router.get("/json")
async def get_metrics_json():
    """Get all metrics in JSON format."""
    return {
        "timestamp": datetime.now().isoformat(),
        "requests": dict(_metrics["requests_total"]),
        "reflections": dict(_metrics["reflections_total"]),
        "alerts": dict(_metrics["alerts_total"]),
        "models": {
            "total": _metrics["models_total"],
            "active": _metrics["active_models"],
        },
    }


@router.post("/reset")
async def reset_metrics():
    """Reset all metrics."""
    global _metrics
    _metrics = {
        "requests_total": defaultdict(int),
        "request_duration_seconds": defaultdict(list),
        "reflections_total": defaultdict(int),
        "alerts_total": defaultdict(int),
        "models_total": 0,
        "active_models": 0,
    }
    return {"message": "Metrics reset"}


# Middleware to record requests automatically
async def metrics_middleware(request, call_next):
    """Middleware to record request metrics."""
    start_time = time.time()

    response = await call_next(request)

    duration = time.time() - start_time
    record_request(request.url.path, duration)

    return response
