"""
Alert and alert-rule endpoints.
"""

import logging
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import POSTGRES_AVAILABLE, SAMPLE_ALERTS, SAMPLE_ALERT_RULES
from app.database import get_db_connection
from app.security import verify_api_key_or_token
from fastapi import Depends

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Alerts"])

try:
    from psycopg2.extras import RealDictCursor
except ImportError:
    RealDictCursor = None


# ---------- Schemas ----------


class AlertResponse(BaseModel):
    id: int
    alert_name: str
    severity: str
    message: str
    metric_name: Optional[str] = None
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    status: str
    fired_at: str
    acknowledged_at: Optional[str] = None
    resolved_at: Optional[str] = None
    notified_channels: Optional[str] = None
    recommendations: Optional[List[Dict[str, Any]]] = None


class AlertCreateRequest(BaseModel):
    alert_name: str = Field(..., min_length=1, max_length=100)
    severity: str = Field(..., pattern="^(info|warning|critical)$")
    message: str = Field(..., min_length=1)
    metric_name: Optional[str] = None
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    notified_channels: Optional[str] = None


class AlertRuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    metric_name: str
    condition: str
    threshold: float
    severity: str
    channels: Optional[str] = None
    is_active: bool
    created_at: str


class AlertRuleCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    metric_name: str = Field(..., min_length=1, max_length=100)
    condition: str = Field(..., pattern="^(>|<|>=|<=|=)$")
    threshold: float
    severity: str = Field(default="warning", pattern="^(info|warning|critical)$")
    channels: Optional[str] = None


# ---------- Endpoints ----------


@router.get("/alerts", response_model=List[AlertResponse])
async def list_alerts(
    status_filter: Optional[str] = None,
    severity: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    auth: dict = Depends(verify_api_key_or_token),
):
    filtered = SAMPLE_ALERTS
    if status_filter:
        filtered = [a for a in filtered if a["status"] == status_filter]
    if severity:
        filtered = [a for a in filtered if a["severity"] == severity]

    if not POSTGRES_AVAILABLE:
        return filtered[offset : offset + limit]

    conn = get_db_connection()
    if not conn:
        return filtered[offset : offset + limit]

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        query = "SELECT * FROM alerts WHERE 1=1"
        params = []

        if status_filter:
            query += " AND status = %s"
            params.append(status_filter)
        if severity:
            query += " AND severity = %s"
            params.append(severity)

        query += " ORDER BY fired_at DESC LIMIT %s OFFSET %s"
        params.extend([limit, offset])

        cursor.execute(query, params)
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        return [
            AlertResponse(
                id=row["id"],
                alert_name=row["alert_name"],
                severity=row["severity"],
                message=row["message"],
                metric_name=row["metric_name"],
                metric_value=row["metric_value"],
                threshold=row["threshold"],
                status=row["status"],
                fired_at=row["fired_at"].isoformat() if row["fired_at"] else "",
                acknowledged_at=(
                    row.get("acknowledged_at").isoformat()
                    if row.get("acknowledged_at")
                    else None
                ),
                resolved_at=(
                    row["resolved_at"].isoformat() if row["resolved_at"] else None
                ),
                notified_channels=row["notified_channels"],
            )
            for row in rows
        ]
    except Exception as e:
        logger.error("alerts_query_failed: %s", e)
        if conn:
            conn.close()
        return SAMPLE_ALERTS[offset : offset + limit]


@router.post("/alerts", response_model=AlertResponse)
async def create_alert(
    req: AlertCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    if not POSTGRES_AVAILABLE:
        new_id = max(a["id"] for a in SAMPLE_ALERTS) + 1 if SAMPLE_ALERTS else 1
        alert = {
            "id": new_id,
            "alert_name": req.alert_name,
            "severity": req.severity,
            "message": req.message,
            "metric_name": req.metric_name,
            "metric_value": req.metric_value,
            "threshold": req.threshold,
            "status": "firing",
            "fired_at": datetime.now().isoformat(),
            "acknowledged_at": None,
            "resolved_at": None,
            "notified_channels": req.notified_channels,
        }
        SAMPLE_ALERTS.insert(0, alert)
        return alert

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            INSERT INTO alerts (alert_name, severity, message, metric_name, metric_value, threshold, status, notified_channels)
            VALUES (%s, %s, %s, %s, %s, %s, 'firing', %s)
            RETURNING *
        """,
            (
                req.alert_name,
                req.severity,
                req.message,
                req.metric_name,
                req.metric_value,
                req.threshold,
                req.notified_channels,
            ),
        )
        row = cursor.fetchone()
        conn.commit()
        cursor.close()
        conn.close()

        return AlertResponse(
            id=row["id"],
            alert_name=row["alert_name"],
            severity=row["severity"],
            message=row["message"],
            metric_name=row["metric_name"],
            metric_value=row["metric_value"],
            threshold=row["threshold"],
            status=row["status"],
            fired_at=row["fired_at"].isoformat() if row["fired_at"] else "",
            acknowledged_at=None,
            resolved_at=None,
            notified_channels=row["notified_channels"],
        )
    except Exception as e:
        logger.error("alert_create_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to create alert: {e}")


@router.put("/alerts/{alert_id}/acknowledge", response_model=AlertResponse)
async def acknowledge_alert(
    alert_id: int,
    auth: dict = Depends(verify_api_key_or_token),
):
    if not POSTGRES_AVAILABLE:
        for alert in SAMPLE_ALERTS:
            if alert["id"] == alert_id:
                alert["status"] = "acknowledged"
                alert["acknowledged_at"] = datetime.now().isoformat()
                return alert
        raise HTTPException(status_code=404, detail="Alert not found")

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            UPDATE alerts SET status = 'acknowledged', acknowledged_at = NOW()
            WHERE id = %s AND status = 'firing' RETURNING *
        """,
            (alert_id,),
        )
        row = cursor.fetchone()
        if not row:
            cursor.close()
            conn.close()
            raise HTTPException(
                status_code=404, detail="Alert not found or already acknowledged"
            )

        conn.commit()
        cursor.close()
        conn.close()

        return AlertResponse(
            id=row["id"],
            alert_name=row["alert_name"],
            severity=row["severity"],
            message=row["message"],
            metric_name=row["metric_name"],
            metric_value=row["metric_value"],
            threshold=row["threshold"],
            status=row["status"],
            fired_at=row["fired_at"].isoformat() if row["fired_at"] else "",
            acknowledged_at=(
                row["acknowledged_at"].isoformat() if row["acknowledged_at"] else None
            ),
            resolved_at=row["resolved_at"].isoformat() if row["resolved_at"] else None,
            notified_channels=row["notified_channels"],
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error("alert_acknowledge_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to acknowledge alert: {e}")


@router.put("/alerts/{alert_id}/resolve", response_model=AlertResponse)
async def resolve_alert(
    alert_id: int,
    auth: dict = Depends(verify_api_key_or_token),
):
    if not POSTGRES_AVAILABLE:
        for alert in SAMPLE_ALERTS:
            if alert["id"] == alert_id:
                alert["status"] = "resolved"
                alert["resolved_at"] = datetime.now().isoformat()
                return alert
        raise HTTPException(status_code=404, detail="Alert not found")

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            UPDATE alerts SET status = 'resolved', resolved_at = NOW()
            WHERE id = %s RETURNING *
        """,
            (alert_id,),
        )
        row = cursor.fetchone()
        if not row:
            cursor.close()
            conn.close()
            raise HTTPException(status_code=404, detail="Alert not found")

        conn.commit()
        cursor.close()
        conn.close()

        return AlertResponse(
            id=row["id"],
            alert_name=row["alert_name"],
            severity=row["severity"],
            message=row["message"],
            metric_name=row["metric_name"],
            metric_value=row["metric_value"],
            threshold=row["threshold"],
            status=row["status"],
            fired_at=row["fired_at"].isoformat() if row["fired_at"] else "",
            acknowledged_at=(
                row["acknowledged_at"].isoformat() if row["acknowledged_at"] else None
            ),
            resolved_at=row["resolved_at"].isoformat() if row["resolved_at"] else None,
            notified_channels=row["notified_channels"],
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error("alert_resolve_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to resolve alert: {e}")


@router.get("/alerts/rules", response_model=List[AlertRuleResponse])
async def list_alert_rules(
    auth: dict = Depends(verify_api_key_or_token),
):
    if not POSTGRES_AVAILABLE:
        return SAMPLE_ALERT_RULES

    conn = get_db_connection()
    if not conn:
        return SAMPLE_ALERT_RULES

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("SELECT * FROM alert_rules ORDER BY created_at DESC")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        return [
            AlertRuleResponse(
                id=row["id"],
                name=row["name"],
                description=row["description"],
                metric_name=row["metric_name"],
                condition=row["condition"],
                threshold=row["threshold"],
                severity=row["severity"],
                channels=row["channels"],
                is_active=row["is_active"],
                created_at=row["created_at"].isoformat() if row["created_at"] else "",
            )
            for row in rows
        ]
    except Exception as e:
        logger.error("alert_rules_query_failed: %s", e)
        if conn:
            conn.close()
        return SAMPLE_ALERT_RULES


@router.post("/alerts/rules", response_model=AlertRuleResponse)
async def create_alert_rule(
    req: AlertRuleCreateRequest,
    auth: dict = Depends(verify_api_key_or_token),
):
    if not POSTGRES_AVAILABLE:
        new_id = max((r["id"] for r in SAMPLE_ALERT_RULES), default=0) + 1
        rule = {
            "id": new_id,
            "name": req.name,
            "description": req.description,
            "metric_name": req.metric_name,
            "condition": req.condition,
            "threshold": req.threshold,
            "severity": req.severity,
            "channels": req.channels,
            "is_active": True,
            "created_at": datetime.now().isoformat(),
        }
        SAMPLE_ALERT_RULES.append(rule)
        return rule

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            INSERT INTO alert_rules (name, description, metric_name, condition, threshold, severity, channels)
            VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING *
        """,
            (
                req.name,
                req.description,
                req.metric_name,
                req.condition,
                req.threshold,
                req.severity,
                req.channels,
            ),
        )
        row = cursor.fetchone()
        conn.commit()
        cursor.close()
        conn.close()

        return AlertRuleResponse(
            id=row["id"],
            name=row["name"],
            description=row["description"],
            metric_name=row["metric_name"],
            condition=row["condition"],
            threshold=row["threshold"],
            severity=row["severity"],
            channels=row["channels"],
            is_active=row["is_active"],
            created_at=row["created_at"].isoformat() if row["created_at"] else "",
        )
    except Exception as e:
        logger.error("alert_rule_create_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to create alert rule: {e}")


@router.delete("/alerts/rules/{rule_id}")
async def delete_alert_rule(
    rule_id: int,
    auth: dict = Depends(verify_api_key_or_token),
):
    global SAMPLE_ALERT_RULES

    if not POSTGRES_AVAILABLE:
        SAMPLE_ALERT_RULES = [r for r in SAMPLE_ALERT_RULES if r["id"] != rule_id]
        return {"status": "deleted", "rule_id": rule_id}

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=503, detail="Database not available")

    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM alert_rules WHERE id = %s", (rule_id,))
        deleted = cursor.rowcount > 0
        conn.commit()
        cursor.close()
        conn.close()

        if not deleted:
            raise HTTPException(status_code=404, detail="Alert rule not found")
        return {"status": "deleted", "rule_id": rule_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("alert_rule_delete_failed: %s", e)
        if conn:
            conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to delete alert rule: {e}")
