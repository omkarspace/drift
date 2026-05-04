import asyncio
from typing import Dict, Any, List, Optional
from pydantic import BaseModel
import time


class HealthCheckResult(BaseModel):
    """Result of a health check."""
    name: str
    status: str
    message: Optional[str] = None
    latency_ms: Optional[float] = None
    details: Optional[Dict[str, Any]] = None


class DependencyHealth(BaseModel):
    """Health status of all dependencies."""
    status: str
    timestamp: str
    version: str
    checks: List[HealthCheckResult]


async def check_database_health() -> HealthCheckResult:
    """Check database connectivity."""
    from app.config import POSTGRES_AVAILABLE
    from app.database import get_db_connection
    import time
    
    start = time.time()
    
    if not POSTGRES_AVAILABLE:
        return HealthCheckResult(
            name="database",
            status="unavailable",
            message="PostgreSQL not available",
            latency_ms=None
        )
    
    try:
        conn = get_db_connection()
        if not conn:
            return HealthCheckResult(
                name="database",
                status="error",
                message="Could not connect",
                latency_ms=(time.time() - start) * 1000
            )
        
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        
        return HealthCheckResult(
            name="database",
            status="healthy",
            message=f"Connection successful",
            latency_ms=(time.time() - start) * 1000,
            details={"test_result": result[0] if result else None}
        )
    except Exception as e:
        return HealthCheckResult(
            name="database",
            status="error",
            message=str(e),
            latency_ms=(time.time() - start) * 1000
        )


async def check_redis_health() -> HealthCheckResult:
    """Check Redis connectivity."""
    from app.config import REDIS_AVAILABLE
    from app.cache import get_redis_client
    import time
    
    start = time.time()
    
    if not REDIS_AVAILABLE:
        return HealthCheckResult(
            name="redis",
            status="unavailable",
            message="Redis not available",
            latency_ms=None
        )
    
    try:
        client = get_redis_client()
        if not client:
            return HealthCheckResult(
                name="redis",
                status="error",
                message="Could not connect",
                latency_ms=(time.time() - start) * 1000
            )
        
        start = time.time()
        client.ping()
        
        return HealthCheckResult(
            name="redis",
            status="healthy",
            message="Connection successful",
            latency_ms=(time.time() - start) * 1000
        )
    except Exception as e:
        return HealthCheckResult(
            name="redis",
            status="error",
            message=str(e),
            latency_ms=(time.time() - start) * 1000
        )


async def check_model_health() -> HealthCheckResult:
    """Check ML model status."""
    from app.config import model, MODEL_VERSION
    import time
    import numpy as np
    
    start = time.time()
    
    if model is None:
        return HealthCheckResult(
            name="model",
            status="error",
            message="Model not loaded",
            latency_ms=None
        )
    
    try:
        test_input = np.array([[5.1, 3.5, 1.4, 0.2]])
        prediction = model.predict(test_input)
        
        return HealthCheckResult(
            name="model",
            status="healthy",
            message=f"Model v{MODEL_VERSION} loaded",
            latency_ms=(time.time() - start) * 1000,
            details={"prediction": prediction.tolist()}
        )
    except Exception as e:
        return HealthCheckResult(
            name="model",
            status="error",
            message=str(e),
            latency_ms=(time.time() - start) * 1000
        )


async def check_disk_health() -> HealthCheckResult:
    """Check disk space."""
    import os
    import time
    
    start = time.time()
    
    try:
        import shutil
        stats = shutil.disk_usage("/")
        
        percent_used = (stats.used / stats.total) * 100
        status = "healthy"
        if percent_used > 90:
            status = "critical"
        elif percent_used > 80:
            status = "warning"
        
        return HealthCheckResult(
            name="disk",
            status=status,
            message=f"{percent_used:.1f}% used",
            latency_ms=(time.time() - start) * 1000,
            details={
                "total_gb": round(stats.total / (1024**3), 1),
                "used_gb": round(stats.used / (1024**3), 1),
                "free_gb": round(stats.free / (1024**3), 1),
                "percent_used": round(percent_used, 1)
            }
        )
    except Exception as e:
        return HealthCheckResult(
            name="disk",
            status="error",
            message=str(e),
            latency_ms=(time.time() - start) * 1000
        )


async def check_memory_health() -> HealthCheckResult:
    """Check memory usage."""
    import time
    
    start = time.time()
    
    try:
        import psutil
        mem = psutil.virtual_memory()
        
        percent_used = mem.percent
        status = "healthy"
        if percent_used > 90:
            status = "critical"
        elif percent_used > 80:
            status = "warning"
        
        return HealthCheckResult(
            name="memory",
            status=status,
            message=f"{percent_used:.1f}% used",
            latency_ms=(time.time() - start) * 1000,
            details={
                "total_gb": round(mem.total / (1024**3), 1),
                "available_gb": round(mem.available / (1024**3), 1),
                "percent_used": round(percent_used, 1)
            }
        )
    except ImportError:
        return HealthCheckResult(
            name="memory",
            status="unavailable",
            message="psutil not installed",
            latency_ms=None
        )
    except Exception as e:
        return HealthCheckResult(
            name="memory",
            status="error",
            message=str(e),
            latency_ms=(time.time() - start) * 1000
        )


async def get_all_dependency_health() -> DependencyHealth:
    """Get health of all dependencies."""
    from datetime import datetime
    from app.config import API_VERSION
    from asyncio import gather
    
    checks = await gather(
        check_database_health(),
        check_redis_health(),
        check_model_health(),
        check_disk_health(),
        check_memory_health(),
    )
    
    overall_status = "healthy"
    if any(c.status == "critical" for c in checks):
        overall_status = "critical"
    elif any(c.status == "error" for c in checks):
        overall_status = "unhealthy"
    elif any(c.status == "warning" for c in checks):
        overall_status = "warning"
    
    return DependencyHealth(
        status=overall_status,
        timestamp=datetime.utcnow().isoformat(),
        version=API_VERSION,
        checks=list(checks)
    )

import asyncio
from typing import Dict, Any, List, Optional
from pydantic import BaseModel
import time
from datetime import datetime