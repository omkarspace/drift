"""
Environment configuration for Darpan.
Load settings from environment variables.
"""

import os
from functools import lru_cache
from typing import Optional
from pydantic import BaseModel, Field

# Module-level constants used by routers
from datetime import datetime

POSTGRES_AVAILABLE = os.getenv("POSTGRES_AVAILABLE", "true").lower() == "true"
REDIS_AVAILABLE = os.getenv("REDIS_AVAILABLE", "true").lower() == "true"
DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/mlmonitoring"
)
MODEL_VERSION = os.getenv("MODEL_VERSION", "1.0.0")
API_VERSION = os.getenv("API_VERSION", "1.0.0")
BUILD_DATE = os.getenv("BUILD_DATE", datetime.utcnow().strftime("%Y-%m-%d"))
SAMPLE_ALERTS = []
SAMPLE_ALERT_RULES = []
_model_registry_store = {}
_feature_reflection_history = {}
metrics_history = []
_ab_experiments = {}
_ab_next_id = 1
model = None
DATA_DIR = os.getenv("DATA_DIR", "/app/data")
PRED_LOG = os.getenv("PRED_LOG", "/var/log/darpan/predictions.log")
RATE_LIMIT_REQUESTS = int(os.getenv("RATE_LIMIT_REQUESTS", "100"))
RATE_LIMIT_WINDOW = os.getenv("RATE_LIMIT_WINDOW", "1minute")


class DatabaseConfig(BaseModel):
    """Database configuration."""

    url: str = Field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/mlmonitoring"
        )
    )
    pool_size: int = int(os.getenv("DB_POOL_SIZE", "10"))
    max_overflow: int = int(os.getenv("DB_MAX_OVERFLOW", "20"))


class RedisConfig(BaseModel):
    """Redis configuration."""

    url: str = Field(
        default_factory=lambda: os.getenv("REDIS_URL", "redis://localhost:6379")
    )


class AuthConfig(BaseModel):
    """Authentication configuration."""

    secret_key: str = Field(
        default_factory=lambda: os.getenv("API_SECRET_KEY", "dev-secret-key")
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30


class OpenAIConfig(BaseModel):
    """OpenAI configuration."""

    api_key: Optional[str] = Field(default_factory=lambda: os.getenv("OPENAI_API_KEY"))
    model: str = Field(default_factory=lambda: os.getenv("OPENAI_MODEL", "gpt-4"))


class OTelConfig(BaseModel):
    """OpenTelemetry configuration."""

    enabled: bool = os.getenv("OTEL_ENABLED", "false").lower() == "true"
    endpoint: Optional[str] = Field(
        default_factory=lambda: os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT")
    )
    service_name: str = Field(
        default_factory=lambda: os.getenv("OTEL_SERVICE_NAME", "darpan-api")
    )


class RateLimitConfig(BaseModel):
    """Rate limit configuration."""

    requests_per_minute: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "60"))
    requests_per_day: int = int(os.getenv("RATE_LIMIT_PER_DAY", "10000"))


class DarpanConfig(BaseModel):
    """Main Darpan configuration."""

    debug: bool = os.getenv("DEBUG", "false").lower() == "true"
    environment: str = Field(
        default_factory=lambda: os.getenv("ENVIRONMENT", "development")
    )
    version: str = Field(default_factory=lambda: os.getenv("VERSION", "1.0.0"))

    database: DatabaseConfig = Field(default_factory=DatabaseConfig)
    redis: RedisConfig = Field(default_factory=RedisConfig)
    auth: AuthConfig = Field(default_factory=AuthConfig)
    openai: OpenAIConfig = Field(default_factory=OpenAIConfig)
    otel: OTelConfig = Field(default_factory=OTelConfig)
    rate_limit: RateLimitConfig = Field(default_factory=RateLimitConfig)

    # Feature flags
    enable_llm_judge: bool = os.getenv("ENABLE_LLM_JUDGE", "true").lower() == "true"
    enable_auto_remediation: bool = (
        os.getenv("ENABLE_AUTO_REMEDIATION", "true").lower() == "true"
    )
    enable_pii_scrubbing: bool = (
        os.getenv("ENABLE_PII_SCRUBBING", "true").lower() == "true"
    )
    enable_audit_log: bool = os.getenv("ENABLE_AUDIT_LOG", "true").lower() == "true"


@lru_cache()
def get_config() -> DarpanConfig:
    """Get cached configuration."""
    return DarpanConfig()


def reload_config():
    """Clear cache to reload config."""
    get_config.cache_clear()


# Environment check
def is_production() -> bool:
    """Check if running in production."""
    return os.getenv("ENVIRONMENT", "development") == "production"


def is_development() -> bool:
    """Check if running in development."""
    return os.getenv("ENVIRONMENT", "development") == "development"


def is_testing() -> bool:
    """Check if running in testing."""
    return os.getenv("ENVIRONMENT", "development") == "testing"
