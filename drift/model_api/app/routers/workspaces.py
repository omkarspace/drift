from typing import List, Optional
import uuid

from fastapi import APIRouter, HTTPException

from app.config import POSTGRES_AVAILABLE
from app.database import get_db_connection

router = APIRouter()


class CreateWorkspaceRequest:
    def __init__(self, name: str, user_id: int):
        self.name = name
        self.user_id = user_id


@router.post("/workspaces/create")
async def create_workspace(payload: CreateWorkspaceRequest):
    if not POSTGRES_AVAILABLE:
        raise HTTPException(status_code=503, detail="Database not available")

    ws_id = str(uuid.uuid4())
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database connection failed")
    try:
        cur = conn.cursor()
        # Create workspace
        cur.execute("INSERT INTO workspaces (id, name) VALUES (%s, %s) RETURNING id;", (ws_id, payload.name))
        row = cur.fetchone()
        conn.commit()
        # Create membership for user as admin (basic bootstrap)
        cur.execute("INSERT INTO memberships (user_id, workspace_id, role) VALUES (%s, %s, %s);", (payload.user_id, ws_id, 'admin'))
        conn.commit()
        cur.close()
        conn.close()
        return {"workspace_id": ws_id, "name": payload.name}
    except Exception as e:
        try:
            conn.rollback()
        except Exception:
            pass
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Workspace creation failed: {e}")


@router.get("/workspaces", response_model=List[dict])
async def list_workspaces():
    if not POSTGRES_AVAILABLE:
        raise HTTPException(status_code=503, detail="Database not available")
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database connection failed")
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, name, created_at FROM workspaces;")
        rows = cur.fetchall()
        cur.close()
        conn.close()
        # Convert rows to dicts
        return [{"id": r[0], "name": r[1], "created_at": r[2]} for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch workspaces: {e}")
