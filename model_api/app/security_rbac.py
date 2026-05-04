from typing import List

from fastapi import Depends, Header, HTTPException


def _get_user_role(x_user_role: str = Header(None)):
    if not x_user_role:
        raise HTTPException(status_code=401, detail="Missing X-User-Role header")
    return x_user_role


def require_roles(roles: List[str]):
    async def _inner(role: str = Depends(_get_user_role)):
        if role not in roles:
            raise HTTPException(status_code=403, detail="Forbidden: insufficient role permissions")
        return role
    return _inner
