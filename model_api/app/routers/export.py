"""
Data export utilities for Darpan.
"""

import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import StreamingResponse

router = APIRouter(prefix="/api/v1/export", tags=["Export"])


class Exporter:
    """Export data in various formats."""
    
    @staticmethod
    def to_json(data: List[Dict[str, Any]]) -> str:
        """Export to JSON."""
        return json.dumps(data, indent=2, default=str)
    
    @staticmethod
    def to_csv(data: List[Dict[str, Any]]) -> str:
        """Export to CSV."""
        if not data:
            return ""
        
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=data[0].keys())
        writer.writeheader()
        writer.writerows(data)
        
        return output.getvalue()
    
    @staticmethod
    def to_parquet(data: List[Dict[str, Any]]) -> bytes:
        """Export to Parquet (requires pyarrow)."""
        try:
            import pyarrow as pa
            import pyarrow.parquet as pq
            
            table = pa.Table.from_pylist(data)
            return pq.write_table(table, as_bytes=True)
        except ImportError:
            raise HTTPException(
                status_code=400,
                detail="Parquet export requires pyarrow: pip install pyarrow"
            )


@router.get("/reflections")
async def export_reflections(
    model_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    format: str = Query("json", pattern="^(json|csv|parquet)$"),
    limit: int = Query(1000, le=10000)
):
    """Export reflection data."""
    # In production, fetch from database
    sample_data = [
        {
            "id": "ref_001",
            "model_id": "churn-v2",
            "prediction": '{"class": "churn", "probability": 0.85}',
            "features": '{"age": 35, "tenure": 24}',
            "actual": '{"class": "churn"}',
            "timestamp": "2024-01-01T00:00:00Z",
            "latency_ms": 45
        }
    ]
    
    if format == "json":
        content = Exporter.to_json(sample_data)
        media_type = "application/json"
        filename = f"reflections_{datetime.now().strftime('%Y%m%d')}.json"
    
    elif format == "csv":
        content = Exporter.to_csv(sample_data)
        media_type = "text/csv"
        filename = f"reflections_{datetime.now().strftime('%Y%m%d')}.csv"
    
    elif format == "parquet":
        content = Exporter.to_parquet(sample_data)
        media_type = "application/octet-stream"
        filename = f"reflections_{datetime.now().strftime('%Y%m%d')}.parquet"
    
    return StreamingResponse(
        iter([content]),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/alerts")
async def export_alerts(
    model_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    format: str = Query("json", pattern="^(json|csv)$"),
    limit: int = Query(1000, le=10000)
):
    """Export alert data."""
    sample_data = [
        {
            "id": "alert_001",
            "model_id": "churn-v2",
            "type": "drift_detected",
            "severity": "warning",
            "message": "Drift score exceeded threshold",
            "acknowledged": False,
            "created_at": "2024-01-01T00:00:00Z"
        }
    ]
    
    if format == "json":
        content = Exporter.to_json(sample_data)
        media_type = "application/json"
    else:
        content = Exporter.to_csv(sample_data)
        media_type = "text/csv"
    
    filename = f"alerts_{datetime.now().strftime('%Y%m%d')}.{format}"
    
    return StreamingResponse(
        iter([content]),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/models")
async def export_models(
    format: str = Query("json", pattern="^(json|csv)$")
):
    """Export model data."""
    sample_data = [
        {
            "id": "model_001",
            "name": "Churn Prediction v2",
            "type": "Classification",
            "framework": "sklearn",
            "status": "active",
            "drift_score": 0.12,
            "created_at": "2024-01-01T00:00:00Z"
        }
    ]
    
    if format == "json":
        content = Exporter.to_json(sample_data)
        media_type = "application/json"
    else:
        content = Exporter.to_csv(sample_data)
        media_type = "text/csv"
    
    filename = f"models_{datetime.now().strftime('%Y%m%d')}.{format}"
    
    return StreamingResponse(
        iter([content]),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/audit")
async def export_audit(
    start_date: str = Query(...),
    end_date: str = Query(...),
    format: str = Query("json", pattern="^(json|csv)$")
):
    """Export audit log."""
    sample_data = [
        {
            "id": "audit_001",
            "action": "model.created",
            "resource_type": "model",
            "user_id": "admin@company.com",
            "details": '{"name": "Churn v2"}',
            "timestamp": "2024-01-01T00:00:00Z"
        }
    ]
    
    if format == "json":
        content = Exporter.to_json(sample_data)
        media_type = "application/json"
    else:
        content = Exporter.to_csv(sample_data)
        media_type = "text/csv"
    
    filename = f"audit_{start_date}_{end_date}.{format}"
    
    return StreamingResponse(
        iter([content]),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )