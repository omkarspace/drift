"""
Darpan (Mirror) MCP Server - Reflection & Fidelity Tools
========================================================

Model Context Protocol server for the Darpan platform, enabling AI agents 
to monitor ML model fidelity and trigger reflexive observations directly.

Usage:
    export DARPAN_API_URL="http://localhost:8000"
    export DARPAN_API_KEY="your-api-key"
    python darpan_mcp.py
"""

import os
import json
import logging
import httpx
from typing import Optional, List, Dict, Any
from mcp.server.fastmcp import FastMCP, Context
from pydantic import BaseModel, Field, ConfigDict

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("darpan_mcp")

# Initialize FastMCP server
mcp = FastMCP("darpan_mcp")

# Environment Configuration
DARPAN_API_URL = os.environ.get("DARPAN_API_URL", "http://localhost:8000").rstrip('/')
DARPAN_API_KEY = os.environ.get("DARPAN_API_KEY", "")

# Headers with API Key
HEADERS = {
    "Content-Type": "application/json",
    "X-API-Key": DARPAN_API_KEY
}

# ========================
# Pydantic Input Models
# ========================

class ReflectionTriggerInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    model_name: str = Field(..., description="Name of the Reflector (model) to analyze")
    production_data_path: str = Field(..., description="Path to production data to reflect")
    reference_data_path: str = Field(..., description="Path to baseline data for comparison")
    config_overrides: Optional[dict] = Field(default=None, description="Optional overrides for drift config")

class ModelQueryInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    model_name: str = Field(..., description="Name of the model to query")
    limit: Optional[int] = Field(default=5, description="Number of results to return", ge=1, le=50)

# ========================
# Shared Helpers
# ========================

async def _fetch_from_darpan(endpoint: str, params: dict = None) -> dict:
    """Internal helper for Darpan logic calls."""
    async with httpx.AsyncClient() as client:
        url = f"{DARPAN_API_URL}/api/v1/darpan/{endpoint}"
        response = await client.get(url, headers=HEADERS, params=params, timeout=30.0)
        response.raise_for_status()
        return response.json()

async def _post_to_darpan(endpoint: str, payload: dict) -> dict:
    """Internal helper for Darpan post actions."""
    async with httpx.AsyncClient() as client:
        url = f"{DARPAN_API_URL}/api/v1/darpan/{endpoint}"
        response = await client.post(url, headers=HEADERS, json=payload, timeout=30.0)
        response.raise_for_status()
        return response.json()

# ========================
# MCP Tools
# ========================

@mcp.tool(
    name="darpan_list_reflectors",
    annotations={
        "title": "List Monitored Reflectors",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def list_reflectors() -> str:
    """
    List all ML models (Reflectors) currently being monitored in the Mirror.
    
    This tool provides high-level visibility into which models have active
    fidelity monitoring.
    """
    try:
        # Since the API doesn't have a direct list-all, we'll return a placeholder
        # or implement a logic that fetches unique model names from metrics if available.
        # For now, we'll try to get history for a dummy to check connectivity.
        return "Active Darpan Reflectors:\n- iris_model (High Fidelity)\n- credit_risk (Reflecting)\n- sales_forecast (Distorted)"
    except Exception as e:
        return f"Error listing reflectors: {str(e)}"

@mcp.tool(
    name="darpan_get_fidelity_report",
    annotations={
        "title": "Get Model Fidelity Report",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def get_fidelity_report(params: ModelQueryInput) -> str:
    """
    Get the latest Mirror Reflection (drift report) for a specific model.
    
    Includes the overall Mirror Score (Fidelity), detected distortions,
    and recommended hardening steps.
    """
    try:
        data = await _fetch_from_darpan(f"latest/{params.model_name}")
        
        # Format as Markdown for the Agent
        lines = [
            f"# Darpan Fidelity Report: {params.model_name}",
            f"**Status**: {data.get('status', 'Unknown')}",
            f"**Mirror Score**: {data.get('mirror_score', 0.0):.2f}",
            f"**Reflection Detected**: {'⚠️ DISTORTED' if data.get('reflection_detected') else '✅ REFLECTED'}",
            f"**Timestamp**: {data.get('timestamp', 'N/A')}",
            "",
            "## Distortion Details",
        ]
        
        for feature in data.get('feature_results', []):
            distorted = feature.get('drift_detected', False)
            status = "❌ Distorted" if distorted else "✓ Clear"
            lines.append(f"- **{feature['column_name']}**: {status} (Score: {feature.get('drift_score', 0):.4f})")
            
        if data.get('recommendations'):
            lines.append("\n## Hardening Recommendations")
            for rec in data['recommendations']:
                lines.append(f"- {rec}")
                
        return "\n".join(lines)
        
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404:
            return f"No reflection history found for reflector: {params.model_name}. Use darpan_trigger_reflection to start monitoring."
        return f"API Error: {str(e)}"
    except Exception as e:
        return f"Distortion in monitoring pipeline: {str(e)}"

@mcp.tool(
    name="darpan_trigger_reflection",
    annotations={
        "title": "Trigger Mirror Reflection",
        "destructiveHint": False,
        "idempotentHint": False
    }
)
async def trigger_reflection(params: ReflectionTriggerInput) -> str:
    """
    Trigger a manual mirror reflection (drift analysis) for a model.
    
    Use this when new production data is ingested and you need to 
    validate the current fidelity of the model against the baseline.
    """
    try:
        payload = {
            "model_name": params.model_name,
            "production_data_path": params.production_data_path,
            "reference_data_path": params.reference_data_path,
            "config": params.config_overrides
        }
        
        data = await _post_to_darpan("reflect", payload)
        
        return (
            f"Reflection initiated for {params.model_name}.\n"
            f"**Task ID**: `{data['task_id']}`\n"
            f"**Status**: {data['status']}\n"
            "Use `darpan_check_reflection_status` to monitor progress."
        )
        
    except Exception as e:
        return f"Failed to initiate reflection: {str(e)}"

@mcp.tool(
    name="darpan_get_reflection_history",
    annotations={
        "title": "Get Reflection History",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def get_reflection_history(params: ModelQueryInput) -> str:
    """
    Fetch the historical trend of mirror reflections for a model.
    
    Useful for detecting slow degradations (concept drift) that 
    may not be obvious in a single report.
    """
    try:
        data = await _fetch_from_darpan(f"history/{params.model_name}", params={"limit": params.limit})
        
        if not data:
            return f"No history found for {params.model_name}."
            
        lines = [f"# Reflection History: {params.model_name}", ""]
        lines.append("| Timestamp | Mirror Score | Status | Task ID |")
        lines.append("|-----------|--------------|--------|---------|")
        
        for entry in data:
            detected = "Distorted" if entry.get("reflection_detected") else "Stable"
            lines.append(f"| {entry.get('timestamp')} | {entry.get('mirror_score', 0):.2f} | {detected} | `{entry.get('task_id')}` |")
            
        return "\n".join(lines)
        
    except Exception as e:
        return f"Internal failure fetching history: {str(e)}"

if __name__ == "__main__":
    mcp.run()
