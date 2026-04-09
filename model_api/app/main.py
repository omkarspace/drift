"""
ML Model API — Application entry point.

All business logic lives in routers/ and schemas/.
This file only wires middleware, routers, and loads the ML model.
"""

import os
import time
import uuid
import logging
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

logger = logging.getLogger("ml_api")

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

# Initialize Prometheus metric gauges with sample values
from app.routers.prediction import (
    ACCURACY_GAUGE, MISSING_RATIO, PRECISION_GAUGE, 
    RECALL_GAUGE, F1_GAUGE, DATA_DRIFT_GAUGE, PREDICTION_DRIFT_GAUGE
)
ACCURACY_GAUGE.set(0.92)
PRECISION_GAUGE.set(0.90)
RECALL_GAUGE.set(0.91)
F1_GAUGE.set(0.905)
DATA_DRIFT_GAUGE.set(0.08)
PREDICTION_DRIFT_GAUGE.set(0.05)
MISSING_RATIO.set(0.02)

# ========================
# Auth dependency
# ========================

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)
BEARER_TOKEN = HTTPBearer(auto_error=False)


async def verify_api_key(
    api_key: Optional[str] = None,
    bearer: Optional[HTTPAuthorizationCredentials] = None,
):
    if not cfg.REQUIRE_AUTH and not cfg.API_KEYS:
        return True
    if api_key and api_key in cfg.API_KEYS:
        return True
    if api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")
    if bearer:
        return True
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="API key is required")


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

    yield
    logger.info("api_shutting_down")


# ========================
# FastAPI App
# ========================

app = FastAPI(
    title="ML Model API",
    description="Production ML Model API with authentication, rate limiting, and monitoring",
    version=API_VERSION,
    lifespan=lifespan,
)

# Rate limiting
if RATE_LIMIT_ENABLED:
    limiter = SlowApiLimiter(key_func=get_remote_address)
    app.state.limiter = limiter

    @app.exception_handler(RateLimitExceeded)
    async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
        return JSONResponse(
            status_code=429,
            content={"error": "rate_limit_exceeded", "detail": str(exc), "retry_after": 60},
            headers={"Retry-After": "60"},
        )

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all for any unhandled exceptions"""
    request_id = getattr(request.state, "request_id", "unknown")
    logger.error("unhandled_exception: id=%s error=%s", request_id, str(exc), exc_info=True)
    
    # Don't leak internal error details in production
    detail = "An internal server error occurred."
    if cfg.DEVELOPMENT_MODE:
        detail = str(exc)
        
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": detail,
            "request_id": request_id,
            "timestamp": datetime.now().isoformat()
        }
    )

# CORS
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Tracing middleware
try:
    from app.middleware import TraceContextPropagationMiddleware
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
        authenticate_user, create_token_response, api_key_manager,
        verify_api_key_or_token, get_current_user,
        LoginRequest, TokenResponse, APIKeyCreate, APIKeyResponse, APIKeyCreateResponse,
    )
    SECURITY_AVAILABLE = True
except ImportError:
    SECURITY_AVAILABLE = False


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
    from app.security import verify_token, DEFAULT_USERS, User
    try:
        token_data = verify_token(refresh_token)
        if token_data.token_type.value != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        username = token_data.sub
        if username not in DEFAULT_USERS:
            raise HTTPException(status_code=401, detail="User not found")
        user = User(**DEFAULT_USERS[username])
        return create_token_response(user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@app.get("/auth/me", tags=["Authentication"])
async def get_current_user_info():
    if not SECURITY_AVAILABLE:
        raise HTTPException(status_code=503, detail="Security module not available")
    from app.security import get_current_user as _gcu
    from fastapi import Depends
    return await _gcu()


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

from app.routers import health, models, alerts, metrics, ab_testing, prediction, distribution, analytics

app.include_router(health.router)
app.include_router(models.router)
app.include_router(alerts.router)
app.include_router(metrics.router)
app.include_router(ab_testing.router)
app.include_router(prediction.router)
app.include_router(distribution.router)
app.include_router(analytics.router)

try:
    from app.routers.llm_monitoring import router as llm_router
    app.include_router(llm_router)
except ImportError:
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

# Drift detection router (optional)
try:
    from app.drift_api import router as drift_router
    app.include_router(drift_router)
except ImportError:
    pass
