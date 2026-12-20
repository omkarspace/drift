"""
GitHub Actions Integration for Darpan Auto-Remediation.

This module enables automatic triggering of GitHub Actions workflows
when drift is detected, enabling closed-loop remediation.

Usage:
    from darpan_sdk.remediation import GitHubRemediation
    
    remediation = GitHubRemediation(
        github_token="ghp_xxx",
        owner="my-org",
        repo="my-models"
    )
    
    # Trigger on drift
    if drift_score > 0.2:
        remediation.trigger_retraining(model_id="churn-model", reason="drift_detected")
"""

import os
import logging
from typing import Optional, Dict, Any, List

logger = logging.getLogger(__name__)

try:
    import httpx
    HTTPX_AVAILABLE = True
except ImportError:
    HTTPX_AVAILABLE = False


class GitHubRemediation:
    """
    Integrate Darpan with GitHub Actions for automated retraining.
    """
    
    def __init__(
        self,
        github_token: Optional[str] = None,
        owner: Optional[str] = None,
        repo: Optional[str] = None,
        default_workflow: str = "retrain-model.yml"
    ):
        """
        Initialize GitHub remediation integration.
        
        Args:
            github_token: GitHub personal access token
            owner: GitHub organization/user
            repo: Repository name
            default_workflow: Default workflow file to trigger
        """
        self.token = github_token or os.environ.get("GITHUB_TOKEN")
        self.owner = owner or os.environ.get("GITHUB_OWNER")
        self.repo = repo or os.environ.get("GITHUB_REPO")
        self.default_workflow = default_workflow
        
        if not self.token:
            logger.warning("GitHub token not configured. Set GITHUB_TOKEN env var.")
        if not self.owner or not self.repo:
            logger.warning("GitHub owner/repo not configured. Set GITHUB_OWNER and GITHUB_REPO.")
    
    def trigger_workflow(
        self,
        workflow_id: str,
        ref: str = "main",
        inputs: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Trigger a GitHub Actions workflow.
        
        Args:
            workflow_id: Workflow file name or ID
            ref: Git ref to run from
            inputs: Workflow inputs
        
        Returns:
            Response with job details
        """
        if not self.token or not self.owner or not self.repo:
            raise ValueError("GitHub credentials not configured")
        
        url = f"https://api.github.com/repos/{self.owner}/{self.repo}/actions/workflows/{workflow_id}/dispatches"
        
        headers = {
            "Authorization": f"token {self.token}",
            "Accept": "application/vnd.github.v3+json"
        }
        
        payload = {
            "ref": ref,
            "inputs": inputs or {}
        }
        
        if HTTPX_AVAILABLE:
            import asyncio
            return asyncio.run(self._trigger_async(url, headers, payload))
        
        import requests
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        return response.json()
    
    async def _trigger_async(self, url: str, headers: dict, payload: dict) -> dict:
        """Async HTTP helper."""
        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            return response.json()
    
    def trigger_retraining(
        self,
        model_id: str,
        reason: str = "drift_detected",
        drift_score: Optional[float] = None,
        data_snapshot: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Trigger model retraining workflow.
        
        Args:
            model_id: Model to retrain
            reason: Reason for retraining
            drift_score: Current drift score (if triggering due to drift)
            data_snapshot: Optional data snapshot ID
        
        Returns:
            Workflow trigger result
        """
        inputs = {
            "model_id": model_id,
            "reason": reason,
            "drift_score": str(drift_score) if drift_score else "",
            "data_snapshot": data_snapshot or ""
        }
        
        try:
            result = self.trigger_workflow(
                workflow_id=self.default_workflow,
                inputs=inputs
            )
            logger.info(f"Retraining triggered for {model_id}: {result}")
            return {
                "status": "triggered",
                "model_id": model_id,
                "workflow": self.default_workflow,
                "reason": reason
            }
        except Exception as e:
            logger.error(f"Failed to trigger retraining: {e}")
            return {
                "status": "failed",
                "model_id": model_id,
                "error": str(e)
            }
    
    def check_workflow_status(self, run_id: int) -> Dict[str, Any]:
        """Check status of a workflow run."""
        if not self.token:
            raise ValueError("GitHub token required")
        
        url = f"https://api.github.com/repos/{self.owner}/{self.repo}/actions/runs/{run_id}"
        headers = {
            "Authorization": f"token {self.token}",
            "Accept": "application/vnd.github.v3+json"
        }
        
        if HTTPX_AVAILABLE:
            import asyncio
            return asyncio.run(self._check_async(url, headers))
        
        import requests
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        return {
            "status": data.get("status"),
            "conclusion": data.get("conclusion"),
            "run_number": data.get("run_number")
        }
    
    async def _check_async(self, url: str, headers: dict) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            data = response.json()
            return {
                "status": data.get("status"),
                "conclusion": data.get("conclusion"),
                "run_number": data.get("run_number")
            }


# Integration with Darpan monitoring
class AutoRemediation:
    """
    Closed-loop remediation that automatically triggers GitHub Actions
    when drift thresholds are exceeded.
    """
    
    def __init__(
        self,
        github: Optional[GitHubRemediation] = None,
        drift_threshold: float = 0.2,
        critical_threshold: float = 0.4
    ):
        """
        Initialize auto-remediation.
        
        Args:
            github: GitHubRemediation instance
            drift_threshold: Threshold to trigger retraining
            critical_threshold: Threshold to trigger immediate rollback
        """
        self.github = github
        self.drift_threshold = drift_threshold
        self.critical_threshold = critical_threshold
    
    def check_and_remediate(
        self,
        model_id: str,
        drift_score: float,
        enable_auto_retrain: bool = True
    ) -> Dict[str, Any]:
        """
        Check drift and trigger remediation if needed.
        
        Args:
            model_id: Model being checked
            drift_score: Current drift score
            enable_auto_retrain: Whether to auto-trigger retraining
        
        Returns:
            Remediation decision
        """
        if drift_score >= self.critical_threshold:
            return {
                "action": "critical_alert",
                "level": "critical",
                "message": f"Critical drift ({drift_score:.2f}) - manual intervention required",
                "model_id": model_id
            }
        
        if drift_score >= self.drift_threshold and enable_auto_retrain and self.github:
            result = self.github.trigger_retraining(
                model_id=model_id,
                reason=f"drift_detected_{drift_score:.2f}",
                drift_score=drift_score
            )
            return {
                "action": "auto_retrain",
                "level": "warning",
                "message": f"Drift detected ({drift_score:.2f}) - retraining triggered",
                "model_id": model_id,
                "result": result
            }
        
        return {
            "action": "none",
            "level": "healthy",
            "message": f"Drift within acceptable range ({drift_score:.2f})",
            "model_id": model_id
        }


# Convenience function
def create_remediation(
    github_token: Optional[str] = None,
    drift_threshold: float = 0.2
) -> AutoRemediation:
    """Create auto-remediation with default settings."""
    github = None
    if github_token or os.environ.get("GITHUB_TOKEN"):
        github = GitHubRemediation(github_token=github_token)
    
    return AutoRemediation(github=github, drift_threshold=drift_threshold)