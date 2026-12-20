"""
Centralized, validated environment configuration for Darpan API.

All environment variables are read and validated here — never scatter
raw os.getenv() calls across routers or services.
"""

from __future__ import annotations

import os
from functools import lru_cache
from typing import List, Optional

from pydantic import BaseModel, Field


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return int(raw)


def _env_list(name: str, default: List[str]) -> List[str]:
    raw = os.getenv(name, "")
    if not raw.strip():
        return list(default)
    return [item.strip() for item in raw.split(",") if item.strip()]


class DatabaseSettings(BaseModel):
    url: str = Field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL",
            "postgresql://postgres:postgres@localhost:5432/mlmonitoring",
        )
    )
    pool_size: int = Field(default_factory=lambda: _env_int("DB_POOL_SIZE", 10))
    max_overflow: int = Field(default_factory=lambda: _env_int("DB_MAX_OVERFLOW", 20))
    pool_timeout: int = Field(default_factory=lambda: _env_int("DB_POOL_TIMEOUT", 30))
    pool_recycle: int = Field(default_factory=lambda: _env_int("DB_POOL_RECYCLE", 3600))
    echo_sql: bool = Field(default_factory=lambda: _env_bool("DB_ECHO_SQL", False))


class RedisSettings(BaseModel):
    url: str = Field(
        default_factory=lambda: os.getenv("REDIS_URL", "redis://localhost:6379/0")
    )


class AuthSettings(BaseModel):
    secret_key: str = Field(
        default_factory=lambda: os.getenv(
            "API_SECRET_KEY",
            os.getenv("SECRET_KEY", "dev-insecure-secret-change-in-production"),
        )
    )
    algorithm: str = Field(default_factory=lambda: os.getenv("JWT_ALGORITHM", "HS256"))
    access_token_expire_minutes: int = Field(
        default_factory=lambda: _env_int("ACCESS_TOKEN_EXPIRE_MINUTES", 30)
    )
    refresh_token_expire_days: int = Field(
        default_factory=lambda: _env_int("REFRESH_TOKEN_EXPIRE_DAYS", 7)
    )


class OpenAISettings(BaseModel):
    api_key: Optional[str] = Field(default_factory=lambda: os.getenv("OPENAI_API_KEY"))
    model: str = Field(default_factory=lambda: os.getenv("OPENAI_MODEL", "gpt-4o-mini"))


class OTelSettings(BaseModel):
    enabled: bool = Field(default_factory=lambda: _env_bool("OTEL_ENABLED", False))
    endpoint: Optional[str] = Field(
        default_factory=lambda: os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT")
    )
    service_name: str = Field(
        default_factory=lambda: os.getenv("OTEL_SERVICE_NAME", "darpan-api")
    )


class RateLimitSettings(BaseModel):
    requests_per_minute: int = Field(
        default_factory=lambda: _env_int("RATE_LIMIT_PER_MINUTE", 100)
    )
    requests_per_day: int = Field(
        default_factory=lambda: _env_int("RATE_LIMIT_PER_DAY", 10000)
    )


class Settings(BaseModel):
    """Main application settings."""

    app_name: str = "Darpan ML Observability API"
    version: str = Field(default_factory=lambda: os.getenv("API_VERSION", "1.0.0"))
    environment: str = Field(
        default_factory=lambda: os.getenv("ENVIRONMENT", "development")
    )
    debug: bool = Field(default_factory=lambda: _env_bool("DEBUG", False))
    log_level: str = Field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO"))
    cors_origins: List[str] = Field(
        default_factory=lambda: _env_list(
            "CORS_ORIGINS", ["http://localhost:3000", "http://127.0.0.1:3000"]
        )
    )
    data_dir: str = Field(default_factory=lambda: os.getenv("DATA_DIR", "./data"))

    database: DatabaseSettings = Field(default_factory=DatabaseSettings)
    redis: RedisSettings = Field(default_factory=RedisSettings)
    auth: AuthSettings = Field(default_factory=AuthSettings)
    openai: OpenAISettings = Field(default_factory=OpenAISettings)
    otel: OTelSettings = Field(default_factory=OTelSettings)
    rate_limit: RateLimitSettings = Field(default_factory=RateLimitSettings)

    enable_llm_judge: bool = Field(
        default_factory=lambda: _env_bool("ENABLE_LLM_JUDGE", True)
    )
    enable_pii_scrubbing: bool = Field(
        default_factory=lambda: _env_bool("ENABLE_PII_SCRUBBING", True)
    )
    enable_audit_log: bool = Field(
        default_factory=lambda: _env_bool("ENABLE_AUDIT_LOG", True)
    )

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    @property
    def is_development(self) -> bool:
        return self.environment.lower() == "development"

    @property
    def is_testing(self) -> bool:
        return self.environment.lower() == "testing"

    def validate_for_startup(self) -> None:
        """Fail fast on insecure configuration in production."""
        if self.is_production:
            if (
                not self.auth.secret_key
                or "dev-insecure" in self.auth.secret_key
                or len(self.auth.secret_key) < 32
            ):
                raise RuntimeError(
                    "Production startup blocked: API_SECRET_KEY must be set to a "
                    "strong random secret (>= 32 characters)."
                )
            if "*" in self.cors_origins:
                raise RuntimeError(
                    "Production startup blocked: wildcard '*' is not allowed in CORS_ORIGINS."
                )


@lru_cache()
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()


def reload_settings() -> Settings:
    """Clear settings cache and return fresh settings."""
    get_settings.cache_clear()
    return get_settings()
