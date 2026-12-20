"""
Backward-compatible configuration module delegating to app.core.config.
"""

from datetime import datetime, timezone

from app.core.config import (
    AuthSettings as AuthConfig,
    DatabaseSettings as DatabaseConfig,
    OpenAISettings as OpenAIConfig,
    OTelSettings as OTelConfig,
    RateLimitSettings as RateLimitConfig,
    RedisSettings as RedisConfig,
    Settings as DarpanConfig,
    get_settings as get_config,
    reload_settings as reload_config,
)

_settings = get_config()

DATABASE_URL = _settings.database.url
API_VERSION = _settings.version
MODEL_VERSION = _settings.version
BUILD_DATE = datetime.now(timezone.utc).strftime("%Y-%m-%d")
DATA_DIR = _settings.data_dir
PRED_LOG = f"{_settings.data_dir}/predictions.log"
BLOCK_ON_GUARDRAIL = False
RATE_LIMIT_REQUESTS = _settings.rate_limit.requests_per_minute
RATE_LIMIT_WINDOW = "1minute"
POSTGRES_AVAILABLE = True
REDIS_AVAILABLE = True

# Legacy in-memory fallbacks referenced by older routers
SAMPLE_ALERTS: list = []
SAMPLE_ALERT_RULES: list = []
_model_registry_store: dict = {}
_feature_reflection_history: dict = {}
metrics_history: list = []
model = None


def is_production() -> bool:
    return get_config().is_production


def is_development() -> bool:
    return get_config().is_development


def is_testing() -> bool:
    return get_config().is_testing


__all__ = [
    "DarpanConfig",
    "DatabaseConfig",
    "RedisConfig",
    "AuthConfig",
    "OpenAIConfig",
    "OTelConfig",
    "RateLimitConfig",
    "get_config",
    "reload_config",
    "is_production",
    "is_development",
    "is_testing",
    "DATABASE_URL",
    "API_VERSION",
    "MODEL_VERSION",
    "BUILD_DATE",
    "DATA_DIR",
    "RATE_LIMIT_REQUESTS",
    "RATE_LIMIT_WINDOW",
    "POSTGRES_AVAILABLE",
    "REDIS_AVAILABLE",
    "SAMPLE_ALERTS",
    "SAMPLE_ALERT_RULES",
    "_model_registry_store",
    "_feature_reflection_history",
    "metrics_history",
    "model",
]
