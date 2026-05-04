from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
import time


router = APIRouter(prefix="/auth", tags=["auth"])


class RefreshRequest(BaseModel):
    token: str


class RefreshResponse(BaseModel):
    token: str
    expiresIn: int


VALID_TOKENS = {
    "user_token_123": {"user_id": "123", "roles": ["admin"]},
    "user_token_456": {"user_id": "456", "roles": ["viewer"]},
}


@router.post("/refresh", response_model=RefreshResponse)
def refresh_token(request: RefreshRequest):
    """Refresh an authentication token."""
    if request.token not in VALID_TOKENS:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    import uuid
    new_token = f"user_token_{uuid.uuid4().hex[:8]}"
    VALID_TOKENS[new_token] = VALID_TOKENS.pop(request.token)
    
    return RefreshResponse(token=new_token, expiresIn=3600)


@router.post("/logout")
def logout(token: str = Depends(lambda: None)):
    """Logout and invalidate token."""
    if token in VALID_TOKENS:
        VALID_TOKENS.pop(token)
    return {"status": "logged_out"}