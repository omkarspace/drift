import os
from typing import List, Literal, Any
from pydantic import BaseModel, Field, field_validator


Environment = Literal["development", "staging", "production"]


class EnvironmentConfig(BaseModel):
    """Environment configuration with validation."""
    
    ENVIRONMENT: Environment = Field(
        default="development",
        description="Runtime environment"
    )
    DEBUG_MODE: bool = Field(default=False)
    LOG_LEVEL: str = Field(default="INFO")
    
    @field_validator("LOG_LEVEL")
    @classmethod
    def validate_log_level(cls, v: str) -> str:
        allowed = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        if v.upper() not in allowed:
            return "INFO"
        return v.upper()
    
    @field_validator("ENVIRONMENT")
    @classmethod
    def validate_environment(cls, v: str) -> str:
        allowed = {"development", "staging", "production"}
        if v.lower() not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of: {allowed}")
        return v.lower()
    
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"
    
    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"
    
    @property
    def is_staging(self) -> bool:
        return self.ENVIRONMENT == "staging"


def get_environment() -> EnvironmentConfig:
    """Get current environment configuration."""
    return EnvironmentConfig(
        ENVIRONMENT=os.environ.get("ENVIRONMENT", "development").lower(),
        DEBUG_MODE=os.environ.get("DEBUG_MODE", "false").lower() == "true",
        LOG_LEVEL=os.environ.get("LOG_LEVEL", "INFO"),
    )


def validate_required_env_vars(required: List[str]) -> List[str]:
    """Validate that required environment variables are set."""
    missing = []
    for var in required:
        if not os.environ.get(var):
            missing.append(var)
    return missing


def get_env_or_fail(key: str, description: str = "") -> str:
    """Get environment variable or raise error if not set."""
    value = os.environ.get(key)
    if not value:
        raise ValueError(f"Required environment variable '{key}' is not set. {description}")
    return value


class DatabaseConfig(BaseModel):
    """Database configuration."""
    
    DATABASE_URL: str = Field(default="")
    POSTGRES_HOST: str = Field(default="localhost")
    POSTGRES_PORT: int = Field(default=5432)
    POSTGRES_DB: str = Field(default="darpan")
    POSTGRES_USER: str = Field(default="darpan")
    POSTGRES_PASSWORD: str = Field(default="")
    
    @field_validator("DATABASE_URL")
    @classmethod
    def build_database_url(cls, v: str, info) -> str:
        if v:
            return v
        data = info.data
        if data.get("POSTGRES_HOST"):
            user = data.get("POSTGRES_USER", "darpan")
            password = data.get("POSTGRES_PASSWORD", "")
            host = data.get("POSTGRES_HOST", "localhost")
            port = data.get("POSTGRES_PORT", 5432)
            db = data.get("POSTGRES_DB", "darpan")
            pw_part = f":{password}" if password else ""
            return f"postgresql://{user}{pw_part}@{host}:{port}/{db}"
        return ""


def get_database_config() -> DatabaseConfig:
    """Get database configuration from environment."""
    return DatabaseConfig(
        DATABASE_URL=os.environ.get("DATABASE_URL", ""),
        POSTGRES_HOST=os.environ.get("POSTGRES_HOST", "localhost"),
        POSTGRES_PORT=int(os.environ.get("POSTGRES_PORT", "5432")),
        POSTGRES_DB=os.environ.get("POSTGRES_DB", "darpan"),
        POSTGRES_USER=os.environ.get("POSTGRES_USER", "darpan"),
        POSTGRES_PASSWORD=os.environ.get("POSTGRES_PASSWORD", ""),
    )


class RedisConfig(BaseModel):
    """Redis configuration."""
    
    REDIS_URL: str = Field(default="redis://localhost:6379")
    REDIS_HOST: str = Field(default="localhost")
    REDIS_PORT: int = Field(default=6379)
    REDIS_PASSWORD: str = Field(default="")
    REDIS_DB: int = Field(default=0)
    
    @field_validator("REDIS_URL")
    @classmethod
    def build_redis_url(cls, v: str, info) -> str:
        if v:
            return v
        data = info.data
        host = data.get("REDIS_HOST", "localhost")
        port = data.get("REDIS_PORT", 6379)
        password = data.get("REDIS_PASSWORD", "")
        db = data.get("REDIS_DB", 0)
        pw_part = f":{password}@" if password else ""
        return f"redis://{pw_part}{host}:{port}/{db}"


def get_redis_config() -> RedisConfig:
    """Get Redis configuration from environment."""
    return RedisConfig(
        REDIS_URL=os.environ.get("REDIS_URL", ""),
        REDIS_HOST=os.environ.get("REDIS_HOST", "localhost"),
        REDIS_PORT=int(os.environ.get("REDIS_PORT", "6379")),
        REDIS_PASSWORD=os.environ.get("REDIS_PASSWORD", ""),
        REDIS_DB=int(os.environ.get("REDIS_DB", "0")),
    )


def validate_environment() -> List[str]:
    """Validate the entire environment configuration."""
    issues = []
    
    env = get_environment()
    
    if env.is_production and env.DEBUG_MODE:
        issues.append("DEBUG_MODE should be false in production")
    
    missing = validate_required_env_vars(["ENVIRONMENT"])
    if missing:
        issues.append(f"Missing required env vars: {missing}")
    
    return issues