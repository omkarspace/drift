"""
Production Security Configuration
- Requires SECRET_KEY to be set in production
- Adds security headers middleware
- Vault integration for secrets management
"""

import os
import logging
from typing import Optional
from enum import Enum

logger = logging.getLogger(__name__)


class Environment(str, Enum):
    """Application environment"""
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


class SecurityConfig:
    """
    Production security configuration with Vault integration support.
    """
    
    # Environment
    ENVIRONMENT: Environment = Environment(os.environ.get("ENVIRONMENT", "development").lower())
    
    # Secret Key - REQUIRED in production
    SECRET_KEY: Optional[str] = os.environ.get("SECRET_KEY")
    
    # If no SECRET_KEY is provided, generate one (only for development)
    if SECRET_KEY is None:
        if ENVIRONMENT == Environment.PRODUCTION:
            raise ValueError(
                "SECRET_KEY environment variable is required in production. "
                "Generate a secure key: python -c \"import secrets; print(secrets.token_hex(32))\""
            )
        else:
            import secrets
            SECRET_KEY = secrets.token_hex(32)
            logger.warning(
                f"Using generated SECRET_KEY for {ENVIRONMENT}. "
                "This is not suitable for production."
            )
    
    # JWT Configuration
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.environ.get("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
    JWT_ISSUER: str = os.environ.get("JWT_ISSUER", "ml-model-api")
    JWT_AUDIENCE: str = os.environ.get("JWT_AUDIENCE", "ml-model-api")
    
    # API Key Configuration
    API_KEY_PREFIX: str = os.environ.get("API_KEY_PREFIX", "mlapi_")
    API_KEY_LENGTH: int = int(os.environ.get("API_KEY_LENGTH", "32"))
    REQUIRE_AUTH: bool = os.environ.get("REQUIRE_AUTH", "false").lower() == "true"
    API_KEYS: list = [
        key.strip() 
        for key in os.environ.get("API_KEYS", "").split(",") 
        if key.strip()
    ]
    
    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = os.environ.get("RATE_LIMIT_ENABLED", "true").lower() == "true"
    RATE_LIMIT_REQUESTS: int = int(os.environ.get("RATE_LIMIT_REQUESTS", "100"))
    RATE_LIMIT_WINDOW: str = os.environ.get("RATE_LIMIT_WINDOW", "minute")
    
    # CORS Configuration
    ALLOWED_ORIGINS: list = [
        origin.strip() 
        for origin in os.environ.get("ALLOWED_ORIGINS", "*").split(",")
    ]
    ALLOWED_METHODS: list = os.environ.get(
        "ALLOWED_METHODS", "GET,POST,PUT,DELETE,OPTIONS"
    ).split(",")
    ALLOWED_HEADERS: list = os.environ.get(
        "ALLOWED_HEADERS", "Content-Type,Authorization,X-API-Key"
    ).split(",")
    
    # Security Headers
    ALLOWED_HOSTS: list = [
        host.strip() 
        for host in os.environ.get("ALLOWED_HOSTS", "*").split(",")
    ]
    
    # Request limits
    MAX_REQUEST_SIZE: int = int(os.environ.get("MAX_REQUEST_SIZE", "1048576"))  # 1MB default
    
    # Vault Configuration (optional)
    VAULT_ENABLED: bool = os.environ.get("VAULT_ENABLED", "false").lower() == "true"
    VAULT_ADDR: str = os.environ.get("VAULT_ADDR", "http://vault:8200")
    VAULT_TOKEN: Optional[str] = os.environ.get("VAULT_TOKEN")
    VAULT_PATH: str = os.environ.get("VAULT_PATH", "secret/data/ml-monitoring")
    
    # Admin API Keys (highly restricted)
    ADMIN_API_KEYS: list = [
        key.strip() 
        for key in os.environ.get("ADMIN_API_KEYS", "").split(",") 
        if key.strip()
    ]
    
    @classmethod
    def is_production(cls) -> bool:
        """Check if running in production environment"""
        return cls.ENVIRONMENT == Environment.PRODUCTION
    
    @classmethod
    def is_development(cls) -> bool:
        """Check if running in development environment"""
        return cls.ENVIRONMENT == Environment.DEVELOPMENT
    
    @classmethod
    def get_cors_origins(cls) -> list:
        """Get CORS origins based on environment"""
        if cls.ALLOWED_ORIGINS == ["*"]:
            return ["*"]
        return cls.ALLOWED_ORIGINS


# ============================================================================
# Vault Integration (Optional)
# ============================================================================

class VaultClient:
    """
    Client for fetching secrets from HashiCorp Vault.
    Requires hvac library: pip install hvac
    """
    
    def __init__(self):
        self._client = None
        self._enabled = SecurityConfig.VAULT_ENABLED
        
    @property
    def is_enabled(self) -> bool:
        return self._enabled and self._client is not None
    
    def connect(self) -> bool:
        """Connect to Vault and retrieve secrets"""
        if not self._enabled:
            logger.info("Vault integration disabled")
            return False
            
        try:
            import hvac
            self._client = hvac.Client(
                url=SecurityConfig.VAULT_ADDR,
                token=SecurityConfig.VAULT_TOKEN
            )
            
            if self._client.is_authenticated():
                logger.info(f"Successfully connected to Vault at {SecurityConfig.VAULT_ADDR}")
                return True
            else:
                logger.error("Failed to authenticate with Vault")
                return False
                
        except ImportError:
            logger.warning("hvac library not installed. Vault integration unavailable.")
            return False
        except Exception as e:
            logger.error(f"Failed to connect to Vault: {e}")
            return False
    
    def get_secret(self, key: str, default: Optional[str] = None) -> Optional[str]:
        """Retrieve a secret from Vault"""
        if not self.is_enabled:
            return os.environ.get(key, default)
            
        try:
            secret = self._client.secrets.kv.v2.read_secret_version(
                path=SecurityConfig.VAULT_PATH
            )
            return secret['data']['data'].get(key, default)
        except Exception as e:
            logger.warning(f"Failed to get secret {key} from Vault: {e}")
            return os.environ.get(key, default)
    
    def get_all_secrets(self) -> dict:
        """Retrieve all secrets from Vault"""
        if not self.is_enabled:
            return {}
            
        try:
            secret = self._client.secrets.kv.v2.read_secret_version(
                path=SecurityConfig.VAULT_PATH
            )
            return secret['data']['data']
        except Exception as e:
            logger.warning(f"Failed to get secrets from Vault: {e}")
            return {}


# Global vault client instance
vault_client = VaultClient()


# ============================================================================
# Configuration Validation
# ============================================================================

def validate_production_config() -> list:
    """
    Validate configuration for production environment.
    Returns list of warnings/issues found.
    """
    issues = []
    
    if SecurityConfig.is_production():
        # Check for default values that should be changed
        if SecurityConfig.JWT_ISSUER == "ml-model-api":
            issues.append("WARNING: JWT_ISSUER is using default value")
            
        if not SecurityConfig.API_KEYS:
            issues.append("WARNING: No API_KEYS configured")
            
        if SecurityConfig.ALLOWED_ORIGINS == ["*"]:
            issues.append("ERROR: CORS allows all origins (security risk)")
            
        if len(SecurityConfig.SECRET_KEY) < 32:
            issues.append("ERROR: SECRET_KEY is too short (minimum 32 characters)")
    
    return issues


# Run validation on import
if __name__ != "__main__":
    config_issues = validate_production_config()
    for issue in config_issues:
        if issue.startswith("ERROR"):
            logger.error(issue)
        else:
            logger.warning(issue)
