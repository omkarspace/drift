"""
WebSocket endpoints for real-time updates.
"""

import logging
import json
from typing import List, Set
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()


class ConnectionManager:
    """Manage WebSocket connections."""
    
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.room_connections: dict[str, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
    
    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
    
    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)
    
    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass
    
    async def broadcast_to_room(self, room: str, message: dict):
        for connection in self.room_connections.get(room, []):
            try:
                await connection.send_json(message)
            except:
                pass
    
    def join_room(self, websocket: WebSocket, room: str):
        if room not in self.room_connections:
            self.room_connections[room] = []
        self.room_connections[room].append(websocket)
    
    def leave_room(self, websocket: WebSocket, room: str):
        if room in self.room_connections:
            self.room_connections[room].remove(websocket)


manager = ConnectionManager()


class WSMessage(BaseModel):
    type: str
    payload: dict


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Main WebSocket endpoint."""
    await manager.connect(websocket)
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            await handle_message(websocket, message)
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("WebSocket disconnected")


async def handle_message(websocket: WebSocket, message: dict):
    """Handle incoming WebSocket messages."""
    msg_type = message.get("type")
    payload = message.get("payload", {})
    
    if msg_type == "ping":
        await manager.send_personal_message({"type": "pong", "payload": {}}, websocket)
    
    elif msg_type == "subscribe":
        room = payload.get("room")
        if room:
            manager.join_room(websocket, room)
            await manager.send_personal_message({
                "type": "subscribed",
                "payload": {"room": room}
            }, websocket)
    
    elif msg_type == "unsubscribe":
        room = payload.get("room")
        if room:
            manager.leave_room(websocket, room)
    
    elif msg_type == "drift_alert":
        # Broadcast drift alert to all
        await manager.broadcast({
            "type": "drift_alert",
            "payload": payload
        })
    
    else:
        logger.warning(f"Unknown message type: {msg_type}")


# Real-time event emitters
async def emit_drift_alert(model_id: str, drift_score: float):
    """Emit drift alert to connected clients."""
    await manager.broadcast({
        "type": "drift_alert",
        "payload": {
            "model_id": model_id,
            "drift_score": drift_score,
            "timestamp": datetime.now().isoformat()
        }
    })


async def emit_model_update(model_id: str, status: str):
    """Emit model status update."""
    await manager.broadcast({
        "type": "model_update",
        "payload": {
            "model_id": model_id,
            "status": status,
            "timestamp": datetime.now().isoformat()
        }
    })


async def emit_notification(user_id: str, notification: dict):
    """Emit notification to specific user."""
    room = f"user:{user_id}"
    await manager.broadcast_to_room(room, {
        "type": "notification",
        "payload": notification
    })


# SSE (Server-Sent Events) alternative
from fastapi.responses import StreamingResponse
import asyncio


@router.get("/sse/{model_id}")
async def sse_endpoint(model_id: str):
    """SSE endpoint for model updates."""
    
    async def event_generator():
        while True:
            # In production, this would be tied to actual model updates
            await asyncio.sleep(5)
            
            yield f"data: {json.dumps({'model_id': model_id, 'timestamp': datetime.now().isoformat()})}\n\n"
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")