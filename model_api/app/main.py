"""
ML Model API — Application entry point.

All business logic lives in routers/ and schemas/.
This file only wires middleware, routers, and loads the ML model.
"""

import os
import time
import uuid
import logging
import warnings
from datetime import datetime
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from slowapi import Limiter as SlowApiLimiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from joblib import dump, load as joblib_load
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

import app.config as cfg
from app.config import (
    API_VERSION, MODEL_VERSION, MODEL_PATH,
    RATE_LIMIT_ENABLED,
)
from app.database import get_db_connection, POSTGRES_AVAILABLE
from app.cache import get_redis_client, REDIS_AVAILABLE
from app.workspace_bootstrap import bootstrap_workspace_for_user
from app.observability import initialize_observability, get_logger, RequestContext

initialize_observability()
logger = get_logger("ml_api")

# ========================
# ML Model
# ========================

def load_or_train_model():
    if os.path.exists(MODEL_PATH):
        try:
            return joblib_load(MODEL_PATH)
        except Exception as e:
            logger.error("model_load_failed: %s", e)

    iris = load_iris()
    X, y = iris.data, iris.target
    pipe = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', LogisticRegression(max_iter=200, random_state=42)),
    ])
    pipe.fit(X, y)
    dump(pipe, MODEL_PATH)
    logger.info("model_trained: dataset=iris version=%s", MODEL_VERSION)
    return pipe


cfg.model = load_or_train_model()

# Initialize Prometheus metric gauges with sample values from Darpan Reflection
from app.routers.reflection import (
    ACCURACY_GAUGE, MISSING_RATIO, PRECISION_GAUGE, 
    RECALL_GAUGE, F1_GAUGE, MIRROR_DIFFERENTIAL_GAUGE, REFLECTION_SHIFT_GAUGE
)
ACCURACY_GAUGE.set(0.92)
PRECISION_GAUGE.set(0.90)
RECALL_GAUGE.set(0.91)
F1_GAUGE.set(0.905)
MIRROR_DIFFERENTIAL_GAUGE.set(0.08)
REFLECTION_SHIFT_GAUGE.set(0.05)
MISSING_RATIO.set(0.02)

# ========================
# Auth dependency
# ========================

# (Legacy auth removed, see app.security)


# ========================
# App lifecycle
# ========================

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("api_starting: version=%s model_version=%s", API_VERSION, MODEL_VERSION)

    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                logger.info("database_connected")
        except Exception as e:
            logger.warning("database_connection_failed: %s", e)

    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                logger.info("cache_connected")
        except Exception as e:
            logger.warning("cache_connection_failed: %s", e)

    # Startup complete
    logger.info("api_ready: version=%s", API_VERSION)
    
    yield
    
    # Graceful shutdown
    logger.info("api_shutting_down: starting")
    
    # Close database connections
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                logger.info("database_connection_closed")
        except Exception as e:
            logger.warning("database_close_failed: %s", e)
    
    # Flush and close Redis
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.flushdb()
                redis_client.close()
                logger.info("cache_connection_closed")
        except Exception as e:
            logger.warning("cache_close_failed: %s", e)
    
    logger.info("api_shutdown_complete")

# ========================
# FastAPI App
# ========================

try:
    from app.observability import TracingManager
    from opentelemetry.trace import SpanKind
except Exception:
    TracingManager = None
    SpanKind = None

app = FastAPI(
    title="Darpan Mirror API",
    description="Darpan - ML Observability Platform. Features: Mirror Differential, Privacy Profiling, Data Lineage, Remediation, Guardrails. Authentication: Use X-User-Role header (admin, data_scientist, ml_engineer, ops, viewer). Rate Limits: 100 requests/minute.",
    version=API_VERSION,
    lifespan=lifespan,
    contact={
        "name": "Darpan Team",
        "url": "https://github.com/anomalyco/darpan"
    },
    license_info={
        "name": "MIT",
        "url": "https://opensource.org/licenses/MIT"
    },
    tags=[
        {"name": "Health", "description": "Health check endpoints"},
        {"name": "Models", "description": "ML model management"},
        {"name": "Reflection", "description": "Mirror differential detection"},
        {"name": "Alerts", "description": "Alert configuration"},
        {"name": "Remediation", "description": "Automated remediation"},
        {"name": "Authentication", "description": "Auth endpoints"},
    ]
)

# Rate limiting
if RATE_LIMIT_ENABLED:
    limiter = SlowApiLimiter(key_func=get_remote_address)

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"error": "rate_limit_exceeded", "detail": str(exc), "retry_after": 60},
        headers={"Retry-After": "60"},
    )


async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all for unhandled exceptions."""
    request_id = getattr(request.state, "request_id", "unknown")
    logger.error("unhandled_exception: request_id=%s error=%s", request_id, str(exc))
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": "An unexpected error occurred",
            "request_id": request_id,
            "timestamp": datetime.now().isoformat()
        }
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Specific handler for HTTPExceptions, ensuring tenant errors are clear"""
    request_id = getattr(request.state, "request_id", "unknown")
    
    # Special handling for tenant isolation failures
    if exc.status_code == 403 and "tenant" in str(exc.detail).lower():
        logger.warning("tenant_access_denied: id=%s detail=%s", request_id, exc.detail)
        return JSONResponse(
            status_code=403,
            content={
                "error": "tenant_access_denied",
                "message": "You do not have permission to access data for this tenant.",
                "request_id": request_id
            }
        )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": "http_error",
            "message": exc.detail,
            "request_id": request_id
        }
    )


# CORS — wildcard blocked in production
_origins_env = os.environ.get("ALLOWED_ORIGINS", "")
_environment = os.environ.get("ENVIRONMENT", "development")

if _origins_env:
    ALLOWED_ORIGINS = [o.strip() for o in _origins_env.split(",") if o.strip()]
elif _environment == "production":
    # No origins configured in production — block everything and warn loudly
    ALLOWED_ORIGINS = []
    warnings.warn(
        "ALLOWED_ORIGINS not set in production! CORS will block all cross-origin requests. "
        "Set ALLOWED_ORIGINS=https://yourdomain.com in your environment.",
        stacklevel=2,
    )
else:
    # Dev mode: allow localhost variants
    ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:8000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Lightweight OpenTelemetry tracing middleware (if available)
try:
    tracer = TracingManager.get_tracer()
    @app.middleware("http")
    async def tracing_middleware(request: __import__('fastapi').Request, call_next):
        try:
            with tracer.start_as_current_span(
                f"HTTP {request.method} {request.url.path}",
                kind=SpanKind.SERVER
            ) as span:
                response = await call_next(request)
                return response
        except Exception:
            return await call_next(request)
except Exception:
    # If OpenTelemetry isn't available, skip tracing
    pass

# Tracing & Tenant Context middleware
try:
    from app.middleware import TraceContextPropagationMiddleware, TenantContextMiddleware
    app.add_middleware(TenantContextMiddleware)
    app.add_middleware(TraceContextPropagationMiddleware)
except ImportError:
    pass

# Security middleware
try:
    from app.security_config import SecurityConfig, vault_client
    from app.security_headers import SecurityHeadersMiddleware, RateLimitMiddleware

    if SecurityConfig.VAULT_ENABLED:
        vault_client.connect()
    app.add_middleware(SecurityHeadersMiddleware)
    if SecurityConfig.RATE_LIMIT_ENABLED:
        app.add_middleware(RateLimitMiddleware)
except ImportError:
    pass

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    request_id = str(uuid.uuid4())
    RequestContext.set("request_id", request_id)
    request.state.request_id = request_id
    response = await call_next(request)
    process_time = time.time() - start_time

    logger.info("request_completed: method=%s path=%s status=%d time_ms=%.2f id=%s",
                request.method, request.url.path, response.status_code,
                process_time * 1000, request_id)

    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = str(process_time)
    return response


# ========================
# Auth endpoints (kept here — small, coupled to security module)
# ========================

try:
    from app.security import (
        authenticate_user, register_user, create_token_response, api_key_manager,
        verify_api_key_or_token, get_current_user, process_forgot_password, complete_password_reset,
        LoginRequest, SignupRequest, ForgotPasswordRequest, ResetPasswordRequest, 
        TokenResponse, APIKeyCreate, APIKeyResponse, APIKeyCreateResponse,
    )
    SECURITY_AVAILABLE = True
except ImportError:
    SECURITY_AVAILABLE = False


@app.post("/auth/forgot-password", tags=["Authentication"])
async def forgot_password(req: ForgotPasswordRequest):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    # Always return 200 to prevent email enumeration, even if false
    process_forgot_password(req.email)
    return {"message": "If that email exists, a password reset link has been sent."}


@app.post("/auth/reset-password", tags=["Authentication"])
async def reset_password(req: ResetPasswordRequest):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    success = complete_password_reset(req.token, req.new_password)
    if not success:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    return {"message": "Password successfully updated. You may now log in."}


@app.post("/auth/signup", tags=["Authentication"])
async def signup(signup_request: SignupRequest):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    user = register_user(signup_request)
    if not user:
        raise HTTPException(status_code=400, detail="Failed to register user")
    # Phase 3.2: Bootstrap a workspace for the new user
    try:
        user_id = getattr(user, 'id', None)
        if user_id is not None:
            workspace_name = f"Workspace for {getattr(user, 'username', getattr(user, 'email', 'user'))}"
            bootstrap_workspace_for_user(user_id, workspace_name)
    except Exception as e:
        logger.warning("workspace_bootstrap_failed_on_signup: %s", e)
    return create_token_response(user)


@app.post("/auth/login", tags=["Authentication"])
async def login(login_request: LoginRequest):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    user = authenticate_user(login_request.username, login_request.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password",
                            headers={"WWW-Authenticate": "Bearer"})
    return create_token_response(user)


@app.post("/auth/refresh", tags=["Authentication"])
async def refresh_token(refresh_token: str):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    from app.security import verify_token, get_user_by_username
    try:
        token_data = verify_token(refresh_token)
        if token_data.token_type.value != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = get_user_by_username(token_data.sub)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return create_token_response(user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="Token refresh failed")


@app.get("/auth/me", tags=["Authentication"])
async def get_current_user_info(request: Request):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    from app.security import verify_token, get_user_by_username
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    token = auth_header.split(" ")[1]
    token_data = verify_token(token)
    user = get_user_by_username(token_data.sub)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {"username": user.username, "email": user.email, "full_name": user.full_name, "scopes": user.scopes}


@app.delete("/auth/me", tags=["Authentication"])
async def delete_current_account(request: Request):
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    from app.security import verify_token, get_user_by_username, soft_delete_account
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    token = auth_header.split(" ")[1]
    token_data = verify_token(token)
    user = get_user_by_username(token_data.sub)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
        
    success = soft_delete_account(user.username)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to delete account")
    return {"message": "Account successfully scheduled for deletion"}


@app.get("/auth/supabase/me", tags=["Authentication"])
async def get_supabase_user_info(request: Request):
    try:
        from .supabase_auth import verify_supabase_token, TokenPayload
    except ImportError:
        raise HTTPException(status_code=503, detail="Supabase auth not configured")

    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header.split(" ")[1]
    try:
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
        token_payload = await verify_supabase_token(credentials)
        return {
            "user_id": token_payload.sub,
            "email": token_payload.email,
            "username": token_payload.user_metadata.get("username"),
            "is_admin": token_payload.app_metadata.get("role") == "admin",
            "role": token_payload.role,
            "user_metadata": token_payload.user_metadata,
            "app_metadata": token_payload.app_metadata,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="Could not validate Supabase credentials")


# ========================
# Include routers
# ========================

from app.routers import health, models, alerts, metrics, ab_testing, reflection, distribution, analytics, workspaces, remediation
try:
    from app.routers.data_lineage import router as data_lineage_router
except Exception:
    data_lineage_router = None
try:
    from app.routers.audit import router as audit_router
except Exception:
    audit_router = None
from app.routers.frontend_logs import router as frontend_logs_router

# Auth router for token refresh
try:
    from app.routers.auth import router as auth_router
    app.include_router(auth_router)
except Exception:
    pass

app.include_router(health.router)
app.include_router(models.router)
app.include_router(alerts.router)
app.include_router(metrics.router)
app.include_router(ab_testing.router)
app.include_router(reflection.router)
app.include_router(distribution.router)
app.include_router(analytics.router)
app.include_router(workspaces.router)

# Remediation router (retrains/workflows)  
app.include_router(remediation.router)
try:
    app.include_router(frontend_logs_router)
except Exception:
    pass

try:
    from app.routers.llm_monitoring import router as llm_router
    app.include_router(llm_router)
except ImportError:
    pass

# Unstructured drift router (pilot for Phase 2)
try:
    from app.routers.unstructured_drift import router as unstructured_drift_router
    app.include_router(unstructured_drift_router)
except Exception:
    pass

if audit_router is not None:
    try:
        app.include_router(audit_router)
    except Exception:
        pass

if data_lineage_router is not None:
    try:
        app.include_router(data_lineage_router)
    except Exception:
        pass

# Optional: include data profiling router if available
try:
    from app.routers.data_profile import router as data_profile_router
    app.include_router(data_profile_router)
except ImportError:
    pass

try:
    from app.routers.guardrails_demo import router as guardrails_demo_router
    app.include_router(guardrails_demo_router)
except ImportError:
    pass

try:
    from app.routers.data_residency import router as data_residency_router
    app.include_router(data_residency_router)
except Exception:
    pass
try:
    from app.routers.ingest import router as ingest_router
    app.include_router(ingest_router)
except ImportError:
    pass

try:
    from app.routers.health_view import router as health_view_router
    app.include_router(health_view_router)
except ImportError:
    pass

# Darpan Mirroring API (The Reflexive Observer)
try:
    from app.darpan_api import router as darpan_router
    app.include_router(darpan_router)
except ImportError:
    pass
