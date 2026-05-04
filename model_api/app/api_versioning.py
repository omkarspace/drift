"""
API versioning utilities.
Supports URL path versioning and header-based API versioning.
"""

from typing import Dict, Optional, Callable
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel


API_VERSION = "v2.1"
API_VERSIONS = {
    "v1": {
        "status": "deprecated",
        "sunset_date": "2024-06-01",
        "deprecation_message": "API v1 is deprecated. Please migrate to v2."
    },
    "v2": {
        "status": "active",
        "sunset_date": None,
        "deprecation_message": None
    },
    "v2.1": {
        "status": "active",
        "sunset_date": None,
        "deprecation_message": None
    }
}


class VersionInfo(BaseModel):
    """API version information."""
    version: str
    status: str
    sunset_date: Optional[str] = None
    deprecation_message: Optional[str] = None


class VersionMetadata(BaseModel):
    """API version metadata response."""
    current_version: str
    supported_versions: list[str]
    default_version: str


def get_version_info(version: str) -> VersionInfo:
    """Get information about a specific API version."""
    if version not in API_VERSIONS:
        raise HTTPException(
            status_code=404,
            detail=f"API version '{version}' not found"
        )
    data = API_VERSIONS[version]
    return VersionInfo(
        version=version,
        status=data["status"],
        sunset_date=data.get("sunset_date"),
        deprecation_message=data.get("deprecation_message")
    )


def get_version_metadata() -> VersionMetadata:
    """Get metadata about all API versions."""
    return VersionMetadata(
        current_version=API_VERSION,
        supported_versions=list(API_VERSIONS.keys()),
        default_version="v2"
    )


def get_client_version(request: Request) -> Optional[str]:
    """Get API version from request."""
    # Try header
    api_version = request.headers.get("X-API-Version")
    if api_version:
        return api_version
    
    # Try URL path
    path = request.url.path
    if "/v1/" in path:
        return "v1"
    if "/v2.1/" in path:
        return "v2.1"
    if "/v2/" in path:
        return "v2"
    
    return None


def require_version(required_version: str) -> Callable:
    """Dependency that requires a specific API version."""
    async def _inner(request: Request) -> str:
        client_version = get_client_version(request)
        
        if not client_version:
            raise HTTPException(
                status_code=400,
                detail=f"X-API-Version header required. Supported: {', '.join(API_VERSIONS.keys())}"
            )
        
        if client_version != required_version:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported API version '{client_version}'. Required: '{required_version}'"
            )
        
        return client_version
    
    return _inner


def create_version_router(prefix: str = "/version") -> APIRouter:
    """Create router for version endpoints."""
    router = APIRouter(prefix=prefix)
    
    @router.get("", response_model=VersionMetadata)
    async def get_versions():
        """Get all supported API versions."""
        return get_version_metadata()
    
    @router.get("/{version}", response_model=VersionInfo)
    async def get_version(version: str):
        """Get information about a specific version."""
        return get_version_info(version)
    
    return router


def is_version_available(version: str) -> bool:
    """Check if a version is available."""
    return version in API_VERSIONS


def is_version_deprecated(version: str) -> bool:
    """Check if a version is deprecated."""
    return API_VERSIONS.get(version, {}).get("status") == "deprecated"