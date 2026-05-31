import os
from typing import Any, Dict, Optional, List
from pydantic import BaseModel, Field, validator


class SecretConfig(BaseModel):
    """Validated secret configuration."""

    database_url: Optional[str] = Field(None, description="Database connection URL")
    redis_url: Optional[str] = Field(None, description="Redis connection URL")
    api_key: Optional[str] = Field(None, description="API key for external services")
    vault_token: Optional[str] = Field(None, description="Vault token")

    @validator("database_url")
    def validate_database_url(cls, v):
        if v and not v.startswith(("postgresql://", "postgres://")):
            raise ValueError(
                "database_url must start with postgresql:// or postgres://"
            )
        return v

    @validator("redis_url")
    def validate_redis_url(cls, v):
        if v and not v.startswith(("redis://", "rediss://")):
            raise ValueError("redis_url must start with redis:// or rediss://")
        return v

    @validator("api_key")
    def validate_api_key(cls, v):
        if v and len(v) < 16:
            raise ValueError("api_key must be at least 16 characters")
        return v


ALLOWED_ENV_VARS = {
    "DATABASE_URL",
    "REDIS_URL",
    "API_KEY",
    "VAULT_TOKEN",
    "VAULT_ADDR",
    "JWT_SECRET",
    "ENCRYPTION_KEY",
    "SMTP_PASSWORD",
    "SMTP_USERNAME",
    "SLACK_WEBHOOK",
    "PAGERDUTY_KEY",
    "GRAFANA_API_KEY",
    "DATABASE_URL",
    "REDIS_URL",
}


def fetch_secrets() -> Dict[str, Any]:
    """Fetch secrets from Vault if available; otherwise return empty dict."""
    try:
        from hvac import Client
    except Exception:
        return _load_from_env()

    vault_addr = os.environ.get("VAULT_ADDR", "http://vault:8200")
    vault_token = os.environ.get("VAULT_TOKEN", "")

    if not vault_token:
        return _load_from_env()

    try:
        client = Client(url=vault_addr, token=vault_token)
        path = os.environ.get("VAULT_SECRET_PATH", "secret/mlmonitoring/config")
        secret = client.secrets.kv.v2.read_secret_version(path=path)
        data = secret.get("data", {}).get("data", {})
        return _validate_and_sanitize(data)
    except Exception as e:
        print(f"Warning: Failed to fetch from Vault: {e}")
        return _load_from_env()


def _load_from_env() -> Dict[str, Any]:
    """Load and validate secrets from environment variables."""
    secrets = {}
    for key in ALLOWED_ENV_VARS:
        value = os.environ.get(key)
        if value:
            secrets[key] = value
    return _validate_and_sanitize(secrets)


def _validate_and_sanitize(data: Dict[str, Any]) -> Dict[str, Any]:
    """Validate and sanitize secrets."""
    validated = {}
    for key, value in data.items():
        if key not in ALLOWED_ENV_VARS:
            continue
        if not value:
            continue
        if key in ("DATABASE_URL", "REDIS_URL"):
            value = value.strip()
        elif key in ("API_KEY", "VAULT_TOKEN", "JWT_SECRET", "ENCRYPTION_KEY"):
            if len(value) < 16:
                print(f"Warning: {key} is too short, skipping")
                continue
        validated[key] = value
    return validated


def get_secret(key: str, default: Optional[str] = None) -> Optional[str]:
    """Get a specific secret by key."""
    secrets = fetch_secrets()
    return secrets.get(key, default)


def validate_secrets() -> List[str]:
    """Validate all secrets and return list of issues."""
    issues = []
    secrets = fetch_secrets()

    if not secrets.get("DATABASE_URL"):
        issues.append("DATABASE_URL is required")

    if not secrets.get("REDIS_URL"):
        issues.append("REDIS_URL is recommended for caching")

    if not secrets.get("API_KEY"):
        issues.append("API_KEY is recommended for external API access")

    return issues


if __name__ == "__main__":
    secrets = fetch_secrets()
    print(f"Loaded {len(secrets)} secrets")
    issues = validate_secrets()
    if issues:
        print("Issues found:", issues)
