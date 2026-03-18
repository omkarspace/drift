"""
ML Model API - Production-ready with authentication, rate limiting, logging, and database support
"""

import os
import time
import uuid
import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from contextlib import asynccontextmanager

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, Response, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from fastapi.limiter import Limiter
from fastapi.limiter import Limiter
from slowapi import Limiter as SlowApiLimiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from pydantic import BaseModel, Field, validator, field_validator, model_validator
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from joblib import dump, load
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST

# Try to import optional dependencies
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

# Supabase Auth (optional)
try:
    from .supabase_auth import (
        verify_supabase_token,
        get_current_user as get_supabase_user,
        is_supabase_configured,
        get_supabase_config,
    )
    SUPABASE_AUTH_AVAILABLE = True
except ImportError:
    SUPABASE_AUTH_AVAILABLE = False

# ========================
# Configuration
# ========================
MODEL_VERSION = "1.0.0"
API_VERSION = "1.0.0"
BUILD_DATE = datetime.now().isoformat()

# Directories
DATA_DIR = os.environ.get("DATA_DIR", "/app/data")
LOG_DIR = os.path.join(os.path.dirname(__file__), 'logs')
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models', 'iris_model.joblib')
PRED_LOG = os.path.join(DATA_DIR, 'predictions.csv')

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(LOG_DIR, exist_ok=True)
os.makedirs(os.path.join(os.path.dirname(__file__), 'models'), exist_ok=True)

# ========================
# Authentication & Security
# ========================
API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)
BEARER_TOKEN = HTTPBearer(auto_error=False)

# Get API keys from environment (comma-separated for multiple keys)
API_KEYS = os.environ.get("API_KEYS", "").split(",") if os.environ.get("API_KEYS") else []
REQUIRE_AUTH = os.environ.get("REQUIRE_AUTH", "false").lower() == "true"

# Rate limiting
RATE_LIMIT_ENABLED = os.environ.get("RATE_LIMIT_ENABLED", "true").lower() == "true"
RATE_LIMIT_REQUESTS = int(os.environ.get("RATE_LIMIT_REQUESTS", "100"))
RATE_LIMIT_WINDOW = os.environ.get("RATE_LIMIT_WINDOW", "minute")

limiter = SlowApiLimiter(key_func=get_remote_address)
limiter_storage_url = os.environ.get("REDIS_URL", "redis://localhost:6379")

# ========================
# Database Configuration
# ========================
DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/mlmonitoring")

# ========================
# Redis Configuration
# ========================
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")
CACHE_TTL = int(os.environ.get("CACHE_TTL", "300"))  # 5 minutes default

# ========================
# Logging Configuration
# ========================
def setup_logging():
    """Setup structured logging"""
    if STRUCTLOG_AVAILABLE:
        structlog.configure(
            processors=[
                structlog.stdlib.filter_by_level,
                structlog.stdlib.add_logger_name,
                structlog.stdlib.add_log_level,
                structlog.stdlib.PositionalArgumentsFormatter(),
                structlog.processors.TimeStamper(fmt="iso"),
                structlog.processors.StackInfoRenderer(),
                structlog.processors.format_exc_info,
                structlog.processors.UnicodeDecoder(),
                structlog.processors.JSONRenderer()
            ],
            wrapper_class=structlog.stdlib.BoundLogger,
            context_class=dict,
            logger_factory=structlog.stdlib.LoggerFactory(),
            cache_logger_on_first_use=True,
        )
        return structlog.get_logger()
    else:
        # Fallback to standard logging
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        return logging.getLogger("ml_api")

logger = setup_logging()

# ========================
# Prometheus Metrics
# ========================
# Optimized histogram buckets for SLO-aware latency monitoring
# Buckets chosen for common API latency SLOs: 50ms, 100ms, 250ms, 500ms, 1s, 2.5s, 5s
LATENCY_BUCKETS = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]

REQUEST_COUNTER = Counter('model_requests_total', 'Total prediction requests', ['endpoint', 'status'])
REQUEST_LATENCY = Histogram(
    'model_request_latency_seconds', 
    'Latency for prediction requests',
    ['endpoint'],
    buckets=LATENCY_BUCKETS  # Now includes proper SLO-aware buckets for p50/p95/p99
)
CLASS_COUNTER = Counter('model_prediction_class_count', 'Count of predictions per class', ['class'])
ACCURACY_GAUGE = Gauge('model_accuracy', 'Rolling model accuracy from feedback')
MISSING_RATIO = Gauge('model_missing_values_ratio', 'Share of missing values in recent inputs')
REQUEST_SIZE = Histogram('model_request_size_bytes', 'Size of prediction request payloads')
PREDICTION_LATENCY = Histogram('model_prediction_time_seconds', 'Time for model prediction only', buckets=LATENCY_BUCKETS)
MODEL_VERSION_GAUGE = Gauge('model_version', 'Current model version', ['version'])
RATE_LIMIT_HITS = Counter('model_rate_limit_hits_total', 'Total rate limit hits')

# SLO-specific counters for error budget tracking
ERROR_COUNTER = Counter('model_errors_total', 'Total prediction errors', ['error_type'])
SUCCESS_COUNTER = Counter('model_success_total', 'Total successful predictions')

# Set model version metric
MODEL_VERSION_GAUGE.labels(version=MODEL_VERSION).set(1)

# ========================
# Redis Client
# ========================
def get_redis_client():
    """Get Redis client if available"""
    if not REDIS_AVAILABLE:
        return None
    try:
        return redis.Redis.from_url(REDIS_URL, decode_responses=True)
    except Exception as e:
        logger.warning("redis_connection_failed", error=str(e))
        return None

# ========================
# Database Connection
# ========================
def get_db_connection():
    """Get database connection if available"""
    if not POSTGRES_AVAILABLE:
        return None
    try:
        return psycopg2.connect(DATABASE_URL)
    except Exception as e:
        logger.warning("database_connection_failed", error=str(e))
        return None

# ========================
# Custom Exceptions
# ========================
class APIKeyNotFoundException(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key is required",
            headers={"WWW-Authenticate": "APIKey"},
        )

class InvalidAPIKeyException(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
            headers={"WWW-Authenticate": "APIKey"},
        )

class RateLimitException(HTTPException):
    def __init__(self, detail: str = "Rate limit exceeded"):
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail,
            headers={"Retry-After": "60"},
        )

class ModelNotLoadedException(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is not loaded",
        )

class InvalidInputException(HTTPException):
    def __init__(self, detail: str):
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=detail,
        )

class DatabaseException(HTTPException):
    def __init__(self, detail: str = "Database operation failed"):
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail,
        )

# ========================
# Dependency: API Key Authentication
# ========================
async def verify_api_key(
    api_key: Optional[str] = Depends(API_KEY_HEADER),
    bearer: Optional[HTTPAuthorizationCredentials] = Depends(BEARER_TOKEN)
):
    """Verify API key or bearer token"""
    # If auth is not required, skip verification
    if not REQUIRE_AUTH and not API_KEYS:
        return True
    
    # Check API key
    if api_key:
        if api_key in API_KEYS:
            return True
        raise InvalidAPIKeyException()
    
    # Check bearer token (for future JWT implementation)
    if bearer:
        # TODO: Implement JWT verification
        return True
    
    raise APIKeyNotFoundException()

# ========================
# Pydantic Models with Enhanced Validation
# ========================
class PredictRequest(BaseModel):
    """Enhanced prediction request with robust validation"""
    sepal_length: float = Field(..., description="Sepal length (cm)", ge=0, le=15)
    sepal_width: float = Field(..., description="Sepal width (cm)", ge=0, le=15)
    petal_length: float = Field(..., description="Petal length (cm)", ge=0, le=25)
    petal_width: float = Field(..., description="Petal width (cm)", ge=0, le=15)
    
    @field_validator('sepal_length', 'sepal_width', 'petal_length', 'petal_width')
    @classmethod
    def validate_positive(cls, v: float) -> float:
        if v < 0:
            raise ValueError('Value must be positive')
        return v
    
    @model_validator(mode='after')
    def validate_iris_range(self):
        """Validate that values are within Iris dataset reasonable range"""
        # Sepal: 4.3-7.9 cm length, 2.0-4.4 cm width
        # Petal: 1.0-6.9 cm length, 0.1-2.5 cm width
        # Allow some tolerance for edge cases
        warnings = []
        if self.sepal_length < 4.0 or self.sepal_length > 8.0:
            warnings.append("sepal_length outside typical Iris range")
        if self.sepal_width < 1.5 or self.sepal_width > 5.0:
            warnings.append("sepal_width outside typical Iris range")
        if warnings:
            logger.warning("unusual_input_values", warnings=warnings)
        return self
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "sepal_length": 5.1,
                    "sepal_width": 3.5,
                    "petal_length": 1.4,
                    "petal_width": 0.2
                }
            ]
        }
    }


class FeedbackRequest(BaseModel):
    """Enhanced feedback request with validation"""
    prediction_id: str = Field(..., min_length=1, max_length=100, description="UUID of the prediction")
    actual: int = Field(..., ge=0, le=2, description="Actual class (0, 1, or 2)")
    
    @field_validator('prediction_id')
    @classmethod
    def validate_uuid_format(cls, v: str) -> str:
        # Basic UUID validation
        if len(v) < 10:
            raise ValueError('Invalid prediction_id format')
        return v
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "prediction_id": "550e8400-e29b-41d4-a716-446655440000",
                    "actual": 0
                }
            ]
        }
    }


class HealthResponse(BaseModel):
    model_config = {'protected_namespaces': ()}
    status: str
    version: str
    model_version: str
    model_loaded: bool
    timestamp: str
    database_connected: bool = False
    cache_connected: bool = False


class ModelInfoResponse(BaseModel):
    model_config = {'protected_namespaces': ()}
    model_type: str
    model_version: str
    api_version: str
    build_date: str
    features: List[Dict[str, str]]
    classes: List[str]
    metrics: Dict[str, Any]
    rate_limiting_enabled: bool
    auth_enabled: bool


class ErrorResponse(BaseModel):
    """Standardized error response"""
    error: str
    detail: str
    request_id: str
    timestamp: str
    path: str


class PredictionResponse(BaseModel):
    """Standardized prediction response"""
    prediction_id: str
    prediction: int
    confidence: Optional[float] = None
    request_id: str
    timestamp: str
    processing_time_ms: float


# ========================
# Redis Cache Functions
# ========================
async def get_cached_prediction(prediction_id: str) -> Optional[Dict]:
    """Get prediction from cache"""
    redis_client = get_redis_client()
    if not redis_client:
        return None
    try:
        cached = redis_client.get(f"prediction:{prediction_id}")
        if cached:
            return json.loads(cached)
    except Exception as e:
        logger.warning("cache_get_failed", error=str(e))
    return None


async def set_cached_prediction(prediction_id: str, data: Dict, ttl: int = CACHE_TTL):
    """Cache prediction"""
    redis_client = get_redis_client()
    if not redis_client:
        return
    try:
        redis_client.setex(f"prediction:{prediction_id}", ttl, json.dumps(data))
    except Exception as e:
        logger.warning("cache_set_failed", error=str(e))


# ========================
# Database Functions
# ========================
async def save_prediction_to_db(record: Dict) -> bool:
    """Save prediction to PostgreSQL"""
    if not POSTGRES_AVAILABLE:
        return False
    
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("""
            INSERT INTO predictions 
            (prediction_id, timestamp, sepal_length, sepal_width, 
             petal_length, petal_width, prediction, actual)
            VALUES (%(prediction_id)s, %(timestamp)s, %(sepal_length)s, 
                    %(sepal_width)s, %(petal_length)s, %(petal_width)s, 
                    %(prediction)s, %(actual)s)
        """, record)
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except Exception as e:
        logger.warning("database_insert_failed", error=str(e))
        if conn:
            conn.close()
        return False


async def get_prediction_from_db(prediction_id: str) -> Optional[Dict]:
    """Get prediction from PostgreSQL"""
    if not POSTGRES_AVAILABLE:
        return None
    
    conn = get_db_connection()
    if not conn:
        return None
    
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("SELECT * FROM predictions WHERE prediction_id = %s", (prediction_id,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return dict(result) if result else None
    except Exception as e:
        logger.warning("database_select_failed", error=str(e))
        if conn:
            conn.close()
        return None


# ========================
# Model Functions
# ========================
def load_or_train_model():
    """Load existing model or train a new one"""
    if os.path.exists(MODEL_PATH):
        try:
            return load(MODEL_PATH)
        except Exception as e:
            logger.error("model_load_failed", error=str(e))
            logger.info("retraining_model")
    
    # Train new model
    iris = load_iris()
    X, y = iris.data, iris.target
    pipe = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', LogisticRegression(max_iter=200, random_state=42))
    ])
    pipe.fit(X, y)
    dump(pipe, MODEL_PATH)
    logger.info("model_trained", dataset="iris", version=MODEL_VERSION)
    return pipe


def get_model_info() -> Dict[str, Any]:
    """Get model metadata if available"""
    if os.path.exists(MODEL_PATH):
        try:
            return {
                'version': MODEL_VERSION,
                'trained_at': datetime.now().isoformat(),
                'dataset': 'iris'
            }
        except:
            pass
    return {
        'version': MODEL_VERSION,
        'trained_at': None,
        'dataset': 'iris'
    }


model = load_or_train_model()


def append_prediction_log(record: dict):
    """Append prediction to CSV log with error handling"""
    try:
        header_needed = not os.path.exists(PRED_LOG)
        df = pd.DataFrame([record])
        df.to_csv(PRED_LOG, mode='a', index=False, header=header_needed)
    except Exception as e:
        logger.error("csv_log_failed", error=str(e))


# ========================
# Custom Error Handlers
# ========================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup/shutdown events"""
    # Startup
    logger.info("api_starting", version=API_VERSION, model_version=MODEL_VERSION)
    
    # Test database connection
    db_connected = False
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                db_connected = True
                logger.info("database_connected")
        except Exception as e:
            logger.warning("database_connection_failed", error=str(e))
    
    # Test Redis connection
    cache_connected = False
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                cache_connected = True
                logger.info("cache_connected")
        except Exception as e:
            logger.warning("cache_connection_failed", error=str(e))
    
    yield
    
    # Shutdown
    logger.info("api_shutting_down")


# ========================
# FastAPI App
# ========================
app = FastAPI(
    title="ML Model API",
    description="Production ML Model API with authentication, rate limiting, and monitoring",
    version=API_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Add rate limiting
if RATE_LIMIT_ENABLED:
    app.state.limiter = limiter
    @app.exception_handler(RateLimitExceeded)
    async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
        RATE_LIMIT_HITS.inc()
        return JSONResponse(
            status_code=429,
            content={
                "error": "rate_limit_exceeded",
                "detail": str(exc),
                "retry_after": 60
            },
            headers={"Retry-After": "60"}
        )

# Add CORS middleware with restrictions
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Add trace context propagation for distributed tracing
# Enables tracing from Next.js frontend → FastAPI → ML services
try:
    from app.middleware import TraceContextPropagationMiddleware
    app.add_middleware(TraceContextPropagationMiddleware)
    logger.info("TraceContextPropagationMiddleware enabled")
except ImportError:
    logger.warning("TraceContextPropagationMiddleware not available")

# Add security middleware from production security modules
try:
    from app.security_config import SecurityConfig, vault_client
    from app.security_headers import SecurityHeadersMiddleware, RateLimitMiddleware
    
    # Initialize Vault client if enabled
    if SecurityConfig.VAULT_ENABLED:
        vault_client.connect()
    
    # Add security headers (OWASP recommended)
    app.add_middleware(SecurityHeadersMiddleware)
    
    # Add rate limiting middleware (production)
    if SecurityConfig.RATE_LIMIT_ENABLED:
        app.add_middleware(RateLimitMiddleware)
        
except ImportError as e:
    logger.warning("security_middleware_not_available", error=str(e))
except Exception as e:
    logger.warning("security_middleware_error", error=str(e))


# ========================
# Middleware
# ========================
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all requests with timing"""
    start_time = time.time()
    request_id = str(uuid.uuid4())
    
    # Add request ID to state
    request.state.request_id = request_id
    
    response = await call_next(request)
    
    # Calculate processing time
    process_time = time.time() - start_time
    
    # Log request
    logger.info(
        "request_completed",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        process_time_ms=round(process_time * 1000, 2),
        request_id=request_id,
        client_ip=request.client.host if request.client else None
    )
    
    # Add headers
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = str(process_time)
    
    return response


# ========================
# Authentication Endpoints
# ========================
# Import security utilities
try:
    from app.security import (
        authenticate_user,
        create_token_response,
        api_key_manager,
        verify_api_key_or_token,
        get_current_user,
        LoginRequest,
        TokenResponse,
        APIKeyCreate,
        APIKeyResponse,
        APIKeyCreateResponse,
        require_scope,
    )
    SECURITY_AVAILABLE = True
except ImportError:
    SECURITY_AVAILABLE = False
    logger.warning("security_module_not_available")


@app.post("/auth/login", response_model=TokenResponse, tags=["Authentication"])
async def login(login_request: LoginRequest):
    """
    OAuth2 compatible login endpoint
    
    Use username/password to obtain access and refresh tokens.
    Default credentials: admin / admin123
    """
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    
    user = authenticate_user(login_request.username, login_request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return create_token_response(user)


@app.post("/auth/refresh", response_model=TokenResponse, tags=["Authentication"])
async def refresh_token(refresh_token: str):
    """
    Refresh access token using refresh token
    """
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    
    from app.security import verify_token, create_token_response, DEFAULT_USERS
    
    try:
        token_data = verify_token(refresh_token)
        if token_data.token_type.value != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
        
        username = token_data.sub
        if username not in DEFAULT_USERS:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        user_data = DEFAULT_USERS[username]
        from app.security import User
        user = User(**user_data)
        
        return create_token_response(user)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e)
        )


@app.get("/auth/me", tags=["Authentication"])
async def get_current_user_info(current_user = Depends(get_current_user)):
    """Get current authenticated user info"""
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    return current_user


# ========================
# Supabase Auth Endpoint (for Supabase JWT tokens)
# ========================
@app.get("/auth/supabase/me", tags=["Authentication"])
async def get_supabase_user_info():
    """
    Get current user info from Supabase JWT token.
    
    This endpoint is used by the frontend after Supabase authentication.
    The frontend sends the Supabase access token in the Authorization header.
    """
    if not SUPABASE_AUTH_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase auth not configured"
        )
    
    # Get the token from the Authorization header
    auth_header = Request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header"
        )
    
    token = auth_header.split(" ")[1]
    
    try:
        # Verify the Supabase token
        from .supabase_auth import verify_supabase_token, TokenPayload
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
        token_payload = await verify_supabase_token(credentials)
        
        # Return user info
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
        logger.error(f"Error verifying Supabase token: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate Supabase credentials"
        )


# ========================
# API Key Management Endpoints
# ========================
@app.post("/auth/api-keys", response_model=APIKeyCreateResponse, tags=["Authentication"])
async def create_api_key(
    key_request: APIKeyCreate,
    current_user = Depends(get_current_user)
):
    """
    Create a new API key
    
    Requires admin scope or authenticated user.
    """
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    
    return api_key_manager.create_key(
        name=key_request.name,
        scopes=key_request.scopes,
        rate_limit=key_request.rate_limit,
        expires_in_days=key_request.expires_in_days
    )


@app.get("/auth/api-keys", response_model=List[APIKeyResponse], tags=["Authentication"])
async def list_api_keys(
    current_user = Depends(get_current_user)
):
    """
    List all API keys for the current user
    """
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    
    return api_key_manager.list_keys()


@app.delete("/auth/api-keys/{key_id}", tags=["Authentication"])
async def revoke_api_key(
    key_id: str,
    current_user = Depends(get_current_user)
):
    """
    Revoke an API key
    """
    if not SECURITY_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Security module not available"
        )
    
    success = api_key_manager.revoke_key(key_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="API key not found"
        )
    
    return {"status": "revoked", "key_id": key_id}
@app.get('/', tags=["Root"])
def root():
    """Root endpoint with basic info"""
    return {
        "service": "ML Model API",
        "version": API_VERSION,
        "status": "running",
        "docs": "/docs"
    }


@app.get('/health', response_model=HealthResponse, tags=["Health"])
async def health_check(
    api_key: Optional[str] = Depends(API_KEY_HEADER)
):
    """Health check endpoint"""
    model_loaded = model is not None
    
    # Test database
    db_connected = False
    if POSTGRES_AVAILABLE:
        try:
            conn = get_db_connection()
            if conn:
                conn.close()
                db_connected = True
        except:
            pass
    
    # Test cache
    cache_connected = False
    if REDIS_AVAILABLE:
        try:
            redis_client = get_redis_client()
            if redis_client:
                redis_client.ping()
                cache_connected = True
        except:
            pass
    
    return HealthResponse(
        status="healthy" if model_loaded else "unhealthy",
        version=API_VERSION,
        model_version=MODEL_VERSION,
        model_loaded=model_loaded,
        timestamp=datetime.now().isoformat(),
        database_connected=db_connected,
        cache_connected=cache_connected
    )


@app.get('/health/ready', tags=["Health"])
async def readiness(
    api_key: Optional[str] = Depends(API_KEY_HEADER)
):
    """Readiness check"""
    if model is None:
        raise ModelNotLoadedException()
    
    # Check data directory is writable
    try:
        test_file = os.path.join(DATA_DIR, '.write_test')
        with open(test_file, 'w') as f:
            f.write('test')
        os.remove(test_file)
    except Exception as e:
        logger.error("data_directory_not_writable", error=str(e))
        raise HTTPException(
            status_code=503, 
            detail="Data directory not writable"
        )
    
    return {"status": "ready", "timestamp": datetime.now().isoformat()}


@app.get('/model/info', response_model=ModelInfoResponse, tags=["Model"])
async def model_info(
    api_key: bool = Depends(verify_api_key)
):
    """Get model metadata and information"""
    info = get_model_info()
    iris = load_iris()
    
    return ModelInfoResponse(
        model_type="LogisticRegression",
        model_version=info.get('version', MODEL_VERSION),
        api_version=API_VERSION,
        build_date=info.get('trained_at', BUILD_DATE),
        features=[
            {"name": "sepal_length", "description": "Sepal length in cm"},
            {"name": "sepal_width", "description": "Sepal width in cm"},
            {"name": "petal_length", "description": "Petal length in cm"},
            {"name": "petal_width", "description": "Petal width in cm"}
        ],
        classes=["setosa", "versicolor", "virginica"],
        metrics={
            "task": "classification",
            "dataset": "iris",
            "n_features": 4,
            "n_classes": 3
        },
        rate_limiting_enabled=RATE_LIMIT_ENABLED,
        auth_enabled=REQUIRE_AUTH or len(API_KEYS) > 0
    )


# ========================
# Model Management Endpoints
# ========================


class ModelRegisterRequest(BaseModel):
    """Request model for registering a new ML model"""
    name: str = Field(..., description="Model name", min_length=1, max_length=100)
    version: str = Field(..., description="Model version", min_length=1, max_length=50)
    model_type: str = Field(..., description="Model type: classification, regression, clustering")
    framework: str = Field(default="sklearn", description="ML framework: sklearn, xgboost, lightgbm, pytorch, tensorflow")
    description: Optional[str] = Field(None, description="Model description")
    features: List[Dict[str, str]] = Field(..., description="Feature definitions")
    classes: Optional[List[str]] = Field(None, description="Class labels for classification")
    metrics: Optional[Dict[str, float]] = Field(None, description="Training metrics")


class ModelRegisterResponse(BaseModel):
    """Response for model registration"""
    model_id: str
    name: str
    version: str
    status: str
    message: str


class ModelListResponse(BaseModel):
    """Response for listing models"""
    models: List[Dict[str, Any]]
    total: int


# In-memory model registry (in production, use a database)
_model_registry_store: Dict[str, Dict[str, Any]] = {}


@app.post("/model/register", response_model=ModelRegisterResponse, tags=["Model"])
async def register_model(
    request: ModelRegisterRequest,
    api_key: bool = Depends(verify_api_key)
):
    """
    Register a new ML model with the monitoring platform.
    
    After registration, you can:
    - Send predictions to /predict with the model_id
    - Monitor drift using /api/v1/drift/detect
    - View metrics in the dashboard
    """
    # Generate unique model ID
    model_id = f"{request.name.lower().replace(' ', '-')}-{request.version}"
    
    # Check if model already exists
    if model_id in _model_registry_store:
        raise HTTPException(
            status_code=409,
            detail=f"Model {request.name} v{request.version} already exists"
        )
    
    # Create model entry
    model_entry = {
        "model_id": model_id,
        "name": request.name,
        "version": request.version,
        "model_type": request.model_type,
        "framework": request.framework,
        "description": request.description or "",
        "features": request.features,
        "classes": request.classes or [],
        "metrics": request.metrics or {},
        "registered_at": datetime.utcnow().isoformat(),
        "status": "registered",
        "predictions_count": 0
    }
    
    _model_registry_store[model_id] = model_entry
    
    logger.info(f"Registered model: {request.name} v{request.version} (ID: {model_id})")
    
    return ModelRegisterResponse(
        model_id=model_id,
        name=request.name,
        version=request.version,
        status="registered",
        message=f"Model {request.name} v{request.version} registered successfully. Use model_id '{model_id}' for predictions."
    )


@app.get("/model/list", response_model=ModelListResponse, tags=["Model"])
async def list_models(
    api_key: bool = Depends(verify_api_key)
):
    """
    List all registered models
    """
    models = list(_model_registry_store.values())
    return ModelListResponse(models=models, total=len(models))


@app.get("/model/{model_id}", tags=["Model"])
async def get_model_details(
    model_id: str,
    api_key: bool = Depends(verify_api_key)
):
    """
    Get detailed information about a specific model
    """
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    
    return _model_registry_store[model_id]


@app.delete("/model/{model_id}", tags=["Model"])
async def delete_model(
    model_id: str,
    api_key: bool = Depends(verify_api_key)
):
    """
    Unregister a model from the platform
    """
    if model_id not in _model_registry_store:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    
    deleted_model = _model_registry_store.pop(model_id)
    logger.info(f"Deleted model: {model_id}")
    
    return {"status": "deleted", "model_id": model_id, "name": deleted_model["name"]}


# ========================
# Slice/Fairness Metrics
# ========================

class SliceMetricResponse(BaseModel):
    """Response model for slice metrics"""
    slice_name: str
    slice_value: str
    model_version: str
    sample_size: int
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1: Optional[float] = None
    tpr: Optional[float] = None  # True Positive Rate
    fpr: Optional[float] = None  # False Positive Rate
    drift_score: Optional[float] = None
    calculated_at: Optional[str] = None


@app.get('/metrics/slices', response_model=List[SliceMetricResponse], tags=["Monitoring"])
async def get_slice_metrics(
    model_version: Optional[str] = None,
    slice_name: Optional[str] = None,
    api_key: bool = Depends(verify_api_key)
):
    """
    Get slice/fairness metrics for model segments.
    
    Returns per-segment metrics including TPR, FPR, accuracy, precision, recall
    for fairness monitoring and bias detection.
    """
    if not POSTGRES_AVAILABLE:
        # Return sample data for demo when database is not available
        return [
            SliceMetricResponse(
                slice_name="region",
                slice_value="US",
                model_version="1.0.0",
                sample_size=1250,
                accuracy=0.92,
                precision=0.90,
                recall=0.91,
                f1=0.905,
                tpr=0.91,
                fpr=0.05,
                drift_score=0.08,
                calculated_at=datetime.utcnow().isoformat()
            ),
            SliceMetricResponse(
                slice_name="region",
                slice_value="EU",
                model_version="1.0.0",
                sample_size=980,
                accuracy=0.89,
                precision=0.87,
                recall=0.88,
                f1=0.875,
                tpr=0.88,
                fpr=0.07,
                drift_score=0.12,
                calculated_at=datetime.utcnow().isoformat()
            ),
            SliceMetricResponse(
                slice_name="region",
                slice_value="APAC",
                model_version="1.0.0",
                sample_size=720,
                accuracy=0.85,
                precision=0.82,
                recall=0.84,
                f1=0.83,
                tpr=0.84,
                fpr=0.10,
                drift_score=0.18,
                calculated_at=datetime.utcnow().isoformat()
            ),
            SliceMetricResponse(
                slice_name="user_type",
                slice_value="premium",
                model_version="1.0.0",
                sample_size=1500,
                accuracy=0.94,
                precision=0.93,
                recall=0.92,
                f1=0.925,
                tpr=0.92,
                fpr=0.03,
                drift_score=0.05,
                calculated_at=datetime.utcnow().isoformat()
            ),
            SliceMetricResponse(
                slice_name="user_type",
                slice_value="standard",
                model_version="1.0.0",
                sample_size=2100,
                accuracy=0.88,
                precision=0.86,
                recall=0.87,
                f1=0.865,
                tpr=0.87,
                fpr=0.08,
                drift_score=0.15,
                calculated_at=datetime.utcnow().isoformat()
            ),
            SliceMetricResponse(
                slice_name="user_type",
                slice_value="trial",
                model_version="1.0.0",
                sample_size=450,
                accuracy=0.82,
                precision=0.79,
                recall=0.81,
                f1=0.80,
                tpr=0.81,
                fpr=0.12,
                drift_score=0.25,
                calculated_at=datetime.utcnow().isoformat()
            ),
        ]
    
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        cursor = conn.cursor()
        
        # Build query
        query = """
            SELECT slice_name, slice_value, model_version, sample_size,
                   accuracy, precision, recall, f1,
                   true_positives, false_positives, true_negatives, false_negatives,
                   created_at
            FROM slice_metrics
            WHERE 1=1
        """
        params = []
        
        if model_version:
            query += " AND model_version = %s"
            params.append(model_version)
        
        if slice_name:
            query += " AND slice_name = %s"
            params.append(slice_name)
        
        query += " ORDER BY slice_name, sample_size DESC"
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        results = []
        for row in rows:
            tp, fp, tn, fn = row[8], row[9], row[10], row[11]
            
            # Calculate TPR and FPR
            tpr = tp / (tp + fn) if (tp + fn) > 0 else None
            fpr = fp / (fp + tn) if (fp + tn) > 0 else None
            
            results.append(SliceMetricResponse(
                slice_name=row[0],
                slice_value=row[1],
                model_version=row[2],
                sample_size=row[3],
                accuracy=row[4],
                precision=row[5],
                recall=row[6],
                f1=row[7],
                tpr=tpr,
                fpr=fpr,
                calculated_at=row[12].isoformat() if row[12] else None
            ))
        
        cursor.close()
        conn.close()
        
        return results
    
    except Exception as e:
        logger.error("slice_metrics_error", error=str(e))
        raise HTTPException(status_code=500, detail=f"Failed to fetch slice metrics: {str(e)}")


@app.get('/metrics', tags=["Monitoring"])
def metrics():
    """Prometheus metrics endpoint"""
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


# ========================
# Drift Detection API (Async with Celery)
# ========================
try:
    from app.drift_api import router as drift_router
    app.include_router(drift_router)
    logger.info("Drift detection API enabled")
except ImportError as e:
    logger.warning(f"Drift detection API not available: {e}")


@app.post('/predict', response_model=PredictionResponse, tags=["Prediction"])
@limiter.limit(f"{RATE_LIMIT_REQUESTS}/{RATE_LIMIT_WINDOW}")
async def predict(
    request: Request,
    req: PredictRequest,
    api_key: bool = Depends(verify_api_key)
):
    """Make a prediction with the ML model"""
    start_time = time.time()
    request_id = str(uuid.uuid4())
    
    try:
        # Increment counter
        REQUEST_COUNTER.labels(endpoint="predict", status="success").inc()
        
        # Prepare input
        payload = np.array([[
            req.sepal_length, 
            req.sepal_width, 
            req.petal_length, 
            req.petal_width
        ]])
        
        # Validate inputs
        if np.isnan(payload).any() or np.isinf(payload).any():
            REQUEST_COUNTER.labels(endpoint="predict", status="validation_error").inc()
            raise InvalidInputException("Invalid input values: NaN or Inf detected")
        
        # Missing ratio metric
        missing_ratio = float(np.isnan(payload).sum()) / payload.size
        MISSING_RATIO.set(missing_ratio)
        
        # Make prediction
        pred = int(model.predict(payload)[0])
        CLASS_COUNTER.labels(str(pred)).inc()
        
        # Generate response
        pred_id = str(uuid.uuid4())
        ts = int(time.time())
        
        # Log for monitoring job
        record = {
            'timestamp': ts,
            'prediction_id': pred_id,
            'sepal_length': req.sepal_length,
            'sepal_width': req.sepal_width,
            'petal_length': req.petal_length,
            'petal_width': req.petal_width,
            'prediction': pred,
            'actual': None
        }
        
        # Try to save to database, fallback to CSV
        db_saved = await save_prediction_to_db(record)
        if not db_saved:
            append_prediction_log(record)
        
        # Cache prediction
        response_data = {
            "prediction_id": pred_id,
            "prediction": pred,
            "request_id": request_id,
            "timestamp": datetime.now().isoformat(),
        }
        await set_cached_prediction(pred_id, response_data)
        
        # Calculate processing time
        process_time = (time.time() - start_time) * 1000
        REQUEST_LATENCY.labels(endpoint="predict").observe(process_time / 1000)
        
        logger.info(
            "prediction_made",
            prediction_id=pred_id,
            prediction=pred,
            request_id=request_id,
            process_time_ms=round(process_time, 2)
        )
        
        return PredictionResponse(
            prediction_id=pred_id,
            prediction=pred,
            request_id=request_id,
            timestamp=datetime.now().isoformat(),
            processing_time_ms=round(process_time, 2)
        )
        
    except InvalidInputException:
        raise
    except HTTPException:
        raise
    except Exception as e:
        REQUEST_COUNTER.labels(endpoint="predict", status="error").inc()
        logger.error("prediction_failed", error=str(e), request_id=request_id)
        raise HTTPException(
            status_code=500, 
            detail=f"Prediction failed: {str(e)}"
        )


@app.post('/feedback', tags=["Prediction"])
async def submit_feedback(
    req: FeedbackRequest,
    api_key: bool = Depends(verify_api_key)
):
    """Submit ground truth for accuracy tracking"""
    
    # Check cache first
    cached = await get_cached_prediction(req.prediction_id)
    if cached:
        logger.info("feedback_for_cached_prediction", prediction_id=req.prediction_id)
    
    # Try database
    if POSTGRES_AVAILABLE:
        conn = get_db_connection()
        if conn:
            try:
                cursor = conn.cursor()
                cursor.execute("""
                    UPDATE predictions 
                    SET actual = %s 
                    WHERE prediction_id = %s
                    AND actual IS NULL
                """, (req.actual, req.prediction_id))
                conn.commit()
                
                # Get updated accuracy
                cursor.execute("""
                    SELECT accuracy_score(actual::int, prediction::int) as acc
                    FROM predictions 
                    WHERE actual IS NOT NULL
                """)
                result = cursor.fetchone()
                if result and result[0]:
                    ACCURACY_GAUGE.set(result[0])
                
                cursor.close()
                conn.close()
                
                logger.info("feedback_saved_to_db", 
                          prediction_id=req.prediction_id, 
                          actual=req.actual)
                
                return {
                    "status": "updated",
                    "prediction_id": req.prediction_id,
                    "actual": req.actual,
                    "source": "database"
                }
            except Exception as e:
                logger.warning("database_feedback_failed", error=str(e))
                if conn:
                    conn.close()
    
    # Fallback to CSV
    if not os.path.exists(PRED_LOG):
        return {"status": "no_log"}
    
    try:
        df = pd.read_csv(PRED_LOG)
    except Exception as e:
        return {"status": "error", "message": str(e)}
    
    if 'prediction_id' not in df.columns:
        return {"status": "invalid_log"}
    
    mask = df['prediction_id'] == req.prediction_id
    if mask.any():
        df.loc[mask, 'actual'] = req.actual
        df.to_csv(PRED_LOG, index=False)
        
        # Update rolling accuracy
        valid = df.dropna(subset=['actual'])
        if not valid.empty:
            acc = accuracy_score(
                valid['actual'].astype(int), 
                valid['prediction'].astype(int)
            )
            ACCURACY_GAUGE.set(acc)
        
        logger.info("feedback_saved_to_csv", 
                   prediction_id=req.prediction_id, 
                   actual=req.actual)
        
        return {
            "status": "updated",
            "prediction_id": req.prediction_id,
            "actual": req.actual,
            "source": "csv"
        }
    else:
        return {
            "status": "not_found",
            "prediction_id": req.prediction_id
        }
