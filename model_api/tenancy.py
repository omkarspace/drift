from typing import Optional


def get_workspace_id_from_headers(headers) -> Optional[str]:
    """Extract workspace id from request headers.
    Prefer X-Workspace-Id, fallback to X_WORKSPACE_ID.
    """
    ws = headers.get("X-Workspace-Id") or headers.get("X_WORKSPACE_ID")
    return ws
