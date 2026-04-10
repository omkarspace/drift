"""
Shared configuration and mutable state for the ML Model API.
All routers and main.py import from here to avoid circular dependencies.
"""

import os
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List

# ========================
# Version / Build
# ========================
MODEL_VERSION = "1.0.0"
API_VERSION = "1.0.0"
BUILD_DATE = datetime.now().isoformat()

# ========================
# Directories
# ========================
DATA_DIR = os.environ.get("DATA_DIR", "/app/data")
LOG_DIR = os.path.join(os.path.dirname(__file__), 'logs')
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models', 'iris_model.joblib')
PRED_LOG = os.path.join(DATA_DIR, 'predictions.csv')

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(LOG_DIR, exist_ok=True)
os.makedirs(os.path.join(os.path.dirname(__file__), 'models'), exist_ok=True)

# ========================
# Dependency availability flags
# ========================
try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
    POSTGRES_AVAILABLE = True
except ImportError:
    POSTGRES_AVAILABLE = False

try:
    import structlog
    STRUCTLOG_AVAILABLE = True
except ImportError:
    STRUCTLOG_AVAILABLE = False

# ========================
# Auth / Rate-limit config
# ========================
API_KEYS = os.environ.get("API_KEYS", "").split(",") if os.environ.get("API_KEYS") else []
REQUIRE_AUTH = os.environ.get("REQUIRE_AUTH", "false").lower() == "true"

RATE_LIMIT_ENABLED = os.environ.get("RATE_LIMIT_ENABLED", "true").lower() == "true"
RATE_LIMIT_REQUESTS = int(os.environ.get("RATE_LIMIT_REQUESTS", "100"))
RATE_LIMIT_WINDOW = os.environ.get("RATE_LIMIT_WINDOW", "minute")

# ========================
# Active Guardrails config
# ========================
BLOCK_ON_GUARDRAIL = os.environ.get("BLOCK_ON_GUARDRAIL", "false").lower() == "true"
GUARDRAIL_THRESHOLD = float(os.environ.get("GUARDRAIL_THRESHOLD", "3.0"))

# ========================
# Database / Redis config
# ========================
DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/darpan_db")
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")
CACHE_TTL = int(os.environ.get("CACHE_TTL", "300"))

# ========================
# Sample data (mutable)
# ========================
SAMPLE_ALERTS: List[Dict[str, Any]] = [
    {"id": 1, "alert_name": "HighMirrorDifferential", "severity": "warning", "message": "Mirror differential score 0.42 exceeds threshold 0.3", "metric_name": "darpan_mirror_differential", "metric_value": 0.42, "threshold": 0.3, "status": "firing", "fired_at": datetime.now().isoformat(), "acknowledged_at": None, "resolved_at": None, "notified_channels": "slack"},
    {"id": 2, "alert_name": "LowMirrorAccuracy", "severity": "critical", "message": "Mirror accuracy dropped to 0.65 below threshold 0.7", "metric_name": "darpan_accuracy", "metric_value": 0.65, "threshold": 0.7, "status": "firing", "fired_at": (datetime.now() - timedelta(hours=1)).isoformat(), "acknowledged_at": None, "resolved_at": None, "notified_channels": "slack,email"},
    {"id": 3, "alert_name": "HighReflectionShift", "severity": "warning", "message": "Prediction reflection shift detected at 0.35", "metric_name": "darpan_prediction_reflection", "metric_value": 0.35, "threshold": 0.3, "status": "acknowledged", "fired_at": (datetime.now() - timedelta(hours=2)).isoformat(), "acknowledged_at": (datetime.now() - timedelta(hours=1)).isoformat(), "resolved_at": None, "notified_channels": "slack"},
    {"id": 4, "alert_name": "HighMissingValues", "severity": "info", "message": "Missing values ratio 0.08 exceeds threshold 0.05", "metric_name": "darpan_missing_ratio", "metric_value": 0.08, "threshold": 0.05, "status": "resolved", "fired_at": (datetime.now() - timedelta(days=1)).isoformat(), "acknowledged_at": (datetime.now() - timedelta(hours=20)).isoformat(), "resolved_at": (datetime.now() - timedelta(hours=18)).isoformat(), "notified_channels": "email"},
    {"id": 5, "alert_name": "CriticalMirrorDifferential", "severity": "critical", "message": "Critical mirror differential detected in petal_length feature", "metric_name": "darpan_mirror_differential", "metric_value": 0.72, "threshold": 0.6, "status": "resolved", "fired_at": (datetime.now() - timedelta(days=2)).isoformat(), "acknowledged_at": (datetime.now() - timedelta(days=1, hours=20)).isoformat(), "resolved_at": (datetime.now() - timedelta(days=1, hours=18)).isoformat(), "notified_channels": "slack,email"},
]

SAMPLE_ALERT_RULES: List[Dict[str, Any]] = []

# ========================
# Mutable shared state
# ========================
model = None  # set by main.py after load_or_train_model()

_model_registry_store: Dict[str, Dict[str, Any]] = {}

_ab_experiments: Dict[int, Dict[str, Any]] = {}
_ab_next_id: int = 1

_custom_metrics_store: Dict[str, Dict[str, Any]] = {
    "custom_reflection_mean": {
        "query": "avg(darpan_mirror_differential)",
        "threshold": 0.25,
        "direction": "above",
        "description": "Average feature reflection across all features"
    },
    "mirror_health_score": {
        "query": "1 - darpan_missing_ratio",
        "threshold": 0.95,
        "direction": "above",
        "description": "Overall mirror health score"
    }
}

metrics_history: List[Dict[str, Any]] = [
    {
        "timestamp": datetime.now().isoformat(),
        "darpan_accuracy": 0.92,
        "darpan_precision": 0.90,
        "darpan_recall": 0.91,
        "darpan_f1_score": 0.905,
        "darpan_mirror_differential_score": 0.08,
        "darpan_prediction_reflection_score": 0.05,
        "darpan_missing_ratio": 0.02,
    }
]

_feature_reflection_history: List[Dict[str, float]] = []
