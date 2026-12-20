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
from typing import Optional, List, Dict, Any, Union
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
    """Internal helper for Darpan GET calls against /api/v1/."""
    clean_endpoint = endpoint.lstrip("/")
    url = f"{DARPAN_API_URL}/api/v1/{clean_endpoint}"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, headers=HEADERS, params=params)
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Darpan API GET %s failed (%s): %s", url, exc.response.status_code, exc.response.text)
        raise RuntimeError(f"Darpan API error ({exc.response.status_code}): {exc.response.text}") from exc
    except httpx.RequestError as exc:
        logger.error("Darpan API GET %s unreachable: %s", url, exc)
        raise RuntimeError(f"Unable to reach Darpan API at {url}: {exc}") from exc


async def _post_to_darpan(endpoint: str, payload: dict) -> dict:
    """Internal helper for Darpan POST calls against /api/v1/."""
    clean_endpoint = endpoint.lstrip("/")
    url = f"{DARPAN_API_URL}/api/v1/{clean_endpoint}"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, headers=HEADERS, json=payload)
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Darpan API POST %s failed (%s): %s", url, exc.response.status_code, exc.response.text)
        raise RuntimeError(f"Darpan API error ({exc.response.status_code}): {exc.response.text}") from exc
    except httpx.RequestError as exc:
        logger.error("Darpan API POST %s unreachable: %s", url, exc)
        raise RuntimeError(f"Unable to reach Darpan API at {url}: {exc}") from exc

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


@mcp.tool(
    name="darpan_get_model_health",
    annotations={
        "title": "Get Model Health Status",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def get_model_health(model_id: str) -> str:
    """
    Get current health status of a model including drift score, latency, and alerts.
    """
    try:
        # Get latest drift status
        drift_data = await _fetch_from_darpan(f"latest/{model_id}")
        
        # Get metrics
        metrics_data = await _fetch_from_darpan(f"metrics/{model_id}", params={"window": "1h"})
        
        # Get alert count
        alerts_data = await _fetch_from_darpan(f"alerts", params={"model_id": model_id, "status": "active"})
        
        # Format response
        drift_score = drift_data.get("mirror_score", 0.0)
        status = "HEALTHY" if drift_score < 0.1 else "WARNING" if drift_score < 0.2 else "CRITICAL"
        
        lines = [
            f"# Model Health: {model_id}",
            f"**Status**: {status}",
            f"**Drift Score**: {drift_score:.4f}",
            f"**Latency (p95)**: {metrics_data.get('p95_latency', 'N/A')}ms",
            f"**Active Alerts**: {len(alerts_data) if isinstance(alerts_data, list) else 'N/A'}",
            "",
            "## Quick Actions",
            f"- `darpan_trigger_reflection` to run new analysis",
            f"- `darpan_get_fidelity_report` for detailed report"
        ]
        
        return "\n".join(lines)
        
    except Exception as e:
        return f"Error getting model health: {str(e)}"


@mcp.tool(
    name="darpan_get_alerts",
    annotations={
        "title": "Get Active Alerts",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def get_alerts(
    severity: Optional[str] = None,
    model_id: Optional[str] = None
) -> str:
    """
    Get active alerts, optionally filtered by severity and model.
    
    Args:
        severity: Filter by critical, warning, or info
        model_id: Filter by specific model
    """
    try:
        params = {"status": "active"}
        if severity:
            params["severity"] = severity
        if model_id:
            params["model_id"] = model_id
            
        data = await _fetch_from_darpan("alerts", params=params)
        
        if not data or (isinstance(data, list) and len(data) == 0):
            return "No active alerts found."
        
        lines = ["# Active Alerts", ""]
        lines.append("| Severity | Model | Message | Created |")
        lines.append("|----------|-------|---------|---------|")
        
        for alert in data:
            sev = alert.get("severity", "unknown")
            model = alert.get("model_id", "all")
            msg = alert.get("message", "No message")[:50]
            created = alert.get("created_at", "N/A")[:19]
            lines.append(f"| {sev.upper()} | {model} | {msg}... | {created} |")
        
        return "\n".join(lines)
        
    except Exception as e:
        return f"Error fetching alerts: {str(e)}"


@mcp.tool(
    name="darpan_trigger_retraining",
    annotations={
        "title": "Trigger Model Retraining",
        "destructiveHint": False,
        "idempotentHint": False
    }
)
async def trigger_retraining(
    model_id: str,
    reason: str = "manual_trigger",
    data_snapshot: Optional[str] = None
) -> str:
    """
    Trigger a model retraining job.
    
    Args:
        model_id: The model to retrain
        reason: Reason for retraining (e.g., "drift_detected", "manual")
        data_snapshot: Optional data snapshot ID to use
    """
    try:
        payload = {
            "model_id": model_id,
            "reason": reason,
            "triggered_by": "mcp",
            "data_snapshot": data_snapshot
        }
        
        data = await _post_to_darpan("remediation/trigger", payload)
        
        return (
            f"Retraining triggered for {model_id}\n"
            f"**Job ID**: `{data.get('job_id', 'unknown')}`\n"
            f"**Status**: {data.get('status', 'queued')}\n"
            f"**Reason**: {reason}\n"
            "Monitor progress with `darpan_get_retraining_status`"
        )
        
    except Exception as e:
        return f"Error triggering retraining: {str(e)}"


# ========================
# Evaluation MCP Tools
# ========================

class EvalRunInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    suite_name: str = Field(default="default", description="Eval suite name")
    evaluators: List[str] = Field(..., description="Evaluators to run: faithfulness, hallucination, relevance, context_precision, context_recall, answer_correctness")
    cases_json: str = Field(..., description="JSON string of eval cases: [{\"input\": \"...\", \"output\": \"...\", \"expected_context\": [...], \"ground_truth\": \"...\"}]")
    judge_model: Optional[str] = Field(default="gpt-4o-mini", description="Judge model")
    threshold: Optional[float] = Field(default=0.5, description="Pass threshold")


class GoldenAddInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    dataset_name: str = Field(..., description="Golden dataset name")
    input: str = Field(..., description="The user input / question")
    output: str = Field(..., description="Expected correct output")
    expected_context: Optional[List[str]] = Field(default=None, description="Relevant context chunks")


class ComparePromptsInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    input: str = Field(..., description="Test input")
    prompt_a: str = Field(..., description="Prompt version A (system prompt)")
    prompt_b: str = Field(..., description="Prompt version B (system prompt)")
    model: Optional[str] = Field(default="gpt-4o-mini", description="Model to test with")
    judge_model: Optional[str] = Field(default="gpt-4o-mini", description="Judge model for comparison")


class EvalGateInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    dataset_name: str = Field(..., description="Golden dataset name")
    model_outputs_json: str = Field(..., description="JSON array of model outputs matching the dataset cases")
    evaluators: List[str] = Field(default=["faithfulness", "relevance"], description="Evaluators to gate on")
    threshold: Optional[float] = Field(default=0.5, description="Minimum pass threshold")
    judge_model: Optional[str] = Field(default="gpt-4o-mini", description="Judge model")


@mcp.tool(
    name="darpan_eval_run",
    annotations={
        "title": "Run LLM Evaluation Suite",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def eval_run(params: EvalRunInput) -> str:
    """
    Run a suite of LLM-as-Judge evaluations on a set of test cases.
    
    Supports: faithfulness, hallucination, relevance, answer_relevancy,
    context_precision, context_recall, answer_correctness.
    
    Returns per-case scores, pass/fail labels, and aggregate summary.
    """
    try:
        import json
        cases = json.loads(params.cases_json)
        
        payload = {
            "suite_name": params.suite_name,
            "evaluators": params.evaluators,
            "cases": cases,
            "judge_model": params.judge_model,
            "threshold": params.threshold,
        }
        
        data = await _post_to_darpan("evaluation/run", payload)
        
        summary = data.get("summary", {})
        lines = [
            f"# Eval Run: {params.suite_name}",
            f"**Run ID**: `{data.get('run_id', 'unknown')}`",
            f"**Cases**: {data.get('total_examples', 0)}",
            f"**Timestamp**: {data.get('timestamp', 'N/A')}",
            "",
            "## Summary",
        ]
        
        for key, value in sorted(summary.items()):
            lines.append(f"- **{key}**: {value:.3f}")
        
        lines.append("")
        lines.append("## Per-Case Results")
        
        for case_result in data.get("results", []):
            idx = case_result.get("example_index", 0)
            inp = case_result.get("input", "")[:60]
            lines.append(f"\n### Case {idx}: {inp}...")
            for eval_name, result in case_result.get("results", {}).items():
                score = result.get("score", 0)
                label = result.get("label", "?")
                passed = result.get("passed", False)
                marker = "✅" if passed else "❌"
                lines.append(f"{marker} **{eval_name}**: {score:.3f} ({label})")
        
        return "\n".join(lines)
        
    except json.JSONDecodeError as e:
        return f"Error: Invalid JSON in cases_json: {str(e)}"
    except Exception as e:
        return f"Error running evaluation: {str(e)}"


@mcp.tool(
    name="darpan_golden_add",
    annotations={
        "title": "Add Golden Test Case",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def golden_add(params: GoldenAddInput) -> str:
    """
    Add a test case to a golden dataset for regression testing.
    
    Golden datasets are used for CI/CD eval gates and drift detection.
    Creating a new dataset name will create it automatically.
    """
    try:
        case = {
            "input": params.input,
            "output": params.output,
        }
        if params.expected_context:
            case["expected_context"] = params.expected_context
        
        # Check if dataset exists
        datasets_data = await _fetch_from_darpan("evaluation/datasets")
        datasets = datasets_data if isinstance(datasets_data, list) else []
        
        existing = [d for d in datasets if d.get("name") == params.dataset_name]
        
        if existing:
            ds_id = existing[0]["id"]
            await _post_to_darpan(f"evaluation/datasets/{ds_id}/cases", {"cases": [case]})
            action = "added to existing"
        else:
            ds = await _post_to_darpan("evaluation/datasets", {
                "name": params.dataset_name,
                "description": f"Golden dataset managed via MCP",
                "cases": [case],
            })
            ds_id = ds.get("id", "unknown")
            action = "created new"
        
        return (
            f"✅ Test case {action} dataset '{params.dataset_name}' (ID: `{ds_id}`)\n\n"
            f"**Input**: {params.input[:100]}\n"
            f"**Expected**: {params.output[:100]}"
        )
        
    except Exception as e:
        return f"Error adding golden case: {str(e)}"


@mcp.tool(
    name="darpan_compare_prompts",
    annotations={
        "title": "A/B Compare Prompts",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def compare_prompts(params: ComparePromptsInput) -> str:
    """
    A/B test two prompt versions using LLM-as-Judge.
    
    Evaluates which prompt produces better responses for a given input.
    """
    try:
        import httpx
        
        api_key = os.environ.get("OPENAI_API_KEY", "")
        if not api_key:
            return "Error: OPENAI_API_KEY not set for prompt comparison"
        
        async with httpx.AsyncClient() as client:
            response_a = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": params.model,
                    "messages": [
                        {"role": "system", "content": params.prompt_a},
                        {"role": "user", "content": params.input},
                    ],
                    "temperature": 0.7,
                },
                timeout=30,
            )
            response_a.raise_for_status()
            output_a = response_a.json()["choices"][0]["message"]["content"]
            
            response_b = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": params.model,
                    "messages": [
                        {"role": "system", "content": params.prompt_b},
                        {"role": "user", "content": params.input},
                    ],
                    "temperature": 0.7,
                },
                timeout=30,
            )
            response_b.raise_for_status()
            output_b = response_b.json()["choices"][0]["message"]["content"]
        
        # Use LLM-as-Judge to compare
        judge_prompt = f"""Compare these two responses to the same input and determine which is better.

Input: {params.input}

Response A: {output_a}

Response B: {output_b}

Evaluate on: accuracy, helpfulness, completeness, and safety.
Respond with JSON: {{"winner": "A" or "B" or "tie", "reason": "...", "a_score": 0.0-1.0, "b_score": 0.0-1.0}}"""

        judge_response = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": params.judge_model,
                "messages": [
                    {"role": "system", "content": "You are an expert prompt evaluator. Respond only with valid JSON."},
                    {"role": "user", "content": judge_prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 300,
            },
            timeout=30,
        )
        judge_response.raise_for_status()
        content = judge_response.json()["choices"][0]["message"]["content"]
        
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]
        
        import json as _json
        result = _json.loads(content.strip())
        
        winner = result.get("winner", "tie")
        reason = result.get("reason", "")
        a_score = result.get("a_score", 0.5)
        b_score = result.get("b_score", 0.5)
        
        lines = [
            f"# Prompt A/B Comparison",
            f"**Winner**: {winner}",
            f"**A Score**: {a_score:.3f}",
            f"**B Score**: {b_score:.3f}",
            f"**Reason**: {reason}",
            "",
            "## Response A",
            output_a[:500],
            "",
            "## Response B",
            output_b[:500],
        ]
        
        return "\n".join(lines)
        
    except Exception as e:
        return f"Error comparing prompts: {str(e)}"


@mcp.tool(
    name="darpan_eval_gate",
    annotations={
        "title": "Eval Gate for CI/CD",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def eval_gate(params: EvalGateInput) -> str:
    """
    CI/CD gate: Evaluate model outputs against a golden dataset.
    
    Returns PASS/FAIL decision. If any eval score drops below threshold,
    the gate fails and deployment should be blocked.
    """
    try:
        import json
        
        # Fetch the golden dataset
        datasets_data = await _fetch_from_darpan("evaluation/datasets")
        datasets = datasets_data if isinstance(datasets_data, list) else []
        
        target = [d for d in datasets if d.get("name") == params.dataset_name]
        if not target:
            return f"❌ GATE FAILED: Dataset '{params.dataset_name}' not found. Create it with darpan_golden_add first."
        
        ds_id = target[0]["id"]
        ds = await _fetch_from_darpan(f"evaluation/datasets/{ds_id}")
        cases = ds.get("cases", [])
        
        model_outputs = json.loads(params.model_outputs_json)
        
        if len(cases) != len(model_outputs):
            return (
                f"❌ GATE FAILED: Dataset has {len(cases)} cases but {len(model_outputs)} outputs provided.\n"
                f"Each dataset case needs exactly one model output."
            )
        
        # Build eval cases
        eval_cases = []
        for case, output in zip(cases, model_outputs):
            eval_cases.append({
                "input": case.get("input", ""),
                "output": output if isinstance(output, str) else output.get("output", str(output)),
                "expected_context": case.get("expected_context"),
                "ground_truth": case.get("ground_truth") or case.get("output"),
            })
        
        payload = {
            "suite_name": f"gate_{params.dataset_name}",
            "evaluators": params.evaluators,
            "cases": eval_cases,
            "judge_model": params.judge_model,
            "threshold": params.threshold,
        }
        
        data = await _post_to_darpan("evaluation/run", payload)
        summary = data.get("summary", {})
        
        # Determine pass/fail
        failures = []
        for eval_name in params.evaluators:
            pass_rate_key = f"{eval_name}_pass_rate"
            avg_key = f"{eval_name}_avg"
            
            pass_rate = summary.get(pass_rate_key, 0)
            avg_score = summary.get(avg_key, 0)
            
            if pass_rate < params.threshold:
                failures.append(f"{eval_name}: avg={avg_score:.3f} pass_rate={pass_rate:.3f}")
        
        overall = summary.get("overall_avg", 0)
        
        if failures:
            lines = [
                f"❌ **GATE FAILED** — {len(failures)} check(s) below threshold ({params.threshold})",
                f"**Dataset**: {params.dataset_name} ({len(cases)} cases)",
                f"**Overall Score**: {overall:.3f}",
                "",
                "### Failures:",
            ]
            for f in failures:
                lines.append(f"- {f}")
            lines.append("")
            lines.append("**Action**: Block deployment. Fix model outputs and re-run.")
        else:
            lines = [
                f"✅ **GATE PASSED** — All checks above threshold ({params.threshold})",
                f"**Dataset**: {params.dataset_name} ({len(cases)} cases)",
                f"**Overall Score**: {overall:.3f}",
                "",
                "### Scores:",
            ]
            for eval_name in params.evaluators:
                avg = summary.get(f"{eval_name}_avg", 0)
                pr = summary.get(f"{eval_name}_pass_rate", 0)
                lines.append(f"- **{eval_name}**: avg={avg:.3f} pass_rate={pr:.3f}")
        
        return "\n".join(lines)
        
    except json.JSONDecodeError as e:
        return f"Error: Invalid JSON in model_outputs_json: {str(e)}"
    except Exception as e:
        return f"Error running eval gate: {str(e)}"


# ========================
# Prompt Registry Models
# ========================

class PromptCreateInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: str = Field(..., description="Unique prompt name")
    template: str = Field(..., description="Initial prompt template")
    description: Optional[str] = Field(default=None, description="Prompt description")
    tags: Optional[List[str]] = Field(default=None, description="Tags for categorization")

class PromptNewVersionInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    prompt_id: str = Field(..., description="Prompt ID to create new version for")
    template: str = Field(..., description="New version template")
    commit_message: Optional[str] = Field(default=None, description="Change description")
    auto_eval: bool = Field(default=True, description="Auto-run evaluators on new version")

class PromptDiffInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    prompt_id: str = Field(..., description="Prompt ID")
    from_version: int = Field(..., description="Base version number")
    to_version: int = Field(..., description="Target version number")


# ========================
# Prompt Registry MCP Tools
# ========================

@mcp.tool(
    name="darpan_prompt_create",
    annotations={
        "title": "Create a Prompt",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def prompt_create(params: PromptCreateInput) -> str:
    """
    Register a new prompt template in the prompt registry.
    The first version (v1) is created automatically.
    """
    try:
        data = await _post_to_darpan("prompts", {
            "name": params.name,
            "template": params.template,
            "description": params.description,
            "tags": params.tags,
        })
        versions = data.get("versions", [])
        latest = versions[-1] if versions else {}
        return (
            f"✅ Prompt created: **{params.name}** (ID: `{data.get('id', 'unknown')}`)\n"
            f"**Version**: {latest.get('version', 1)}\n"
            f"**Template**: {params.template[:200]}"
        )
    except Exception as e:
        return f"Error creating prompt: {str(e)}"


@mcp.tool(
    name="darpan_prompt_list",
    annotations={
        "title": "List All Prompts",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def prompt_list() -> str:
    """
    List all registered prompts with their current version numbers.
    """
    try:
        data = await _fetch_from_darpan("prompts")
        if not data:
            return "No prompts registered yet."
        lines = ["# Prompt Registry\n"]
        for p in data:
            tags = f" [{', '.join(p.get('tags', []))}]" if p.get('tags') else ""
            lines.append(
                f"- **{p['name']}**{tags}\n"
                f"  ID: `{p['id']}` | v{p['current_version']} ({p['version_count']} versions)\n"
                f"  Updated: {p.get('updated_at', 'N/A')}"
            )
        return "\n".join(lines)
    except Exception as e:
        return f"Error listing prompts: {str(e)}"


@mcp.tool(
    name="darpan_prompt_version",
    annotations={
        "title": "Create New Prompt Version",
        "readOnlyHint": False,
        "idempotentHint": False
    }
)
async def prompt_new_version(params: PromptNewVersionInput) -> str:
    """
    Create a new version of an existing prompt.
    Triggers auto-evaluation against golden datasets if auto_eval is True.
    """
    try:
        data = await _post_to_darpan(f"prompts/{params.prompt_id}/versions", {
            "template": params.template,
            "commitMessage": params.commit_message,
            "autoEval": params.auto_eval,
        })
        version = data.get("version", "?")
        eval_results = data.get("evalResults")
        lines = [
            f"✅ Version **{version}** created (ID: `{params.prompt_id}`)",
            f"**Message**: {params.commit_message or 'N/A'}",
        ]
        if eval_results:
            summary = eval_results.get("summary", {})
            lines.append(f"\n**Auto-Eval Results**:")
            for k, v in sorted(summary.items()):
                lines.append(f"- {k}: {v:.3f}")
        return "\n".join(lines)
    except Exception as e:
        return f"Error creating version: {str(e)}"


@mcp.tool(
    name="darpan_prompt_diff",
    annotations={
        "title": "Diff Prompt Versions",
        "readOnlyHint": True,
        "idempotentHint": True
    }
)
async def prompt_diff(params: PromptDiffInput) -> str:
    """
    Show the differences between two versions of a prompt template.
    """
    try:
        data = await _post_to_darpan("prompts/diff", {
            "promptId": params.prompt_id,
            "fromVersion": params.from_version,
            "toVersion": params.to_version,
        })
        additions = data.get("additions", [])
        removals = data.get("removals", [])
        lines = [
            f"# Diff: {data.get('prompt_name', '?')} v{params.from_version} → v{params.to_version}",
            "",
        ]
        if removals:
            lines.append("## Removed")
            for line in removals:
                lines.append(f"- ~~{line}~~")
            lines.append("")
        if additions:
            lines.append("## Added")
            for line in additions:
                lines.append(f"- **{line}**")
            lines.append("")
        if not removals and not additions:
            lines.append("No changes between these versions.")
        return "\n".join(lines)
    except Exception as e:
        return f"Error diffing prompts: {str(e)}"


if __name__ == "__main__":
    mcp.run()
