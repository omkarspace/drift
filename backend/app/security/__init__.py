"""
Security package — merged from security.py, security_config.py, security_rbac.py.

All symbols are re-exported so that existing imports from `app.security` keep working.
"""

# ruff: noqa: F401

from app.security.config import (
    Environment,
    SecurityConfig,
    VaultClient,
    vault_client,
    validate_production_config,
    ENVIRONMENT,
    SECRET_KEY,
    ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS,
    JWT_ISSUER,
    JWT_AUDIENCE,
    API_KEY_PREFIX,
    API_KEY_LENGTH,
    RATE_LIMIT_PER_USER,
    RATE_LIMIT_PER_API_KEY,
    _get_db_connection,
)

from app.security.auth import (
    JWT_AVAILABLE,
    HF_HUB_AVAILABLE,
    BCRYPT_AVAILABLE,
    validate_hf_token,
    pwd_context,
    verify_password,
    get_password_hash,
    TokenType,
    TokenData,
    create_access_token,
    create_refresh_token,
    verify_token,
)

from app.security.api_keys import (
    APIKeyManager,
    api_key_manager,
    APIKeyCreate,
    APIKeyResponse,
    APIKeyCreateResponse,
    APIKeyStatus,
)

from app.security.users import (
    User,
    UserInDB,
    LoginRequest,
    SignupRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    TokenResponse,
    authenticate_user,
    register_user,
    get_user_by_username,
    soft_delete_account,
    process_forgot_password,
    complete_password_reset,
    create_token_response,
)

from app.security.deps import (
    security,
    api_key_header,
    get_current_user,
    get_current_active_user,
    require_scope,
    verify_api_key_or_token,
    UserRole,
    require_roles,
    require_all_roles,
    get_user_role,
)

# Re-export context vars that were previously re-exported through security.py
from app.database import current_tenant_id, bypass_rls
