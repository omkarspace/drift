import os
import json
import logging
import requests
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class RetrainingTrigger:
    """
    Dispatcher for automated retraining triggers.
    Supports GitHub Actions, GitLab Pipelines, and generic webhooks.
    """
    
    def __init__(self):
        self.github_token = os.environ.get("GITHUB_TOKEN")
        self.github_repo = os.environ.get("GITHUB_REPO") # e.g. "user/repo"
        self.github_workflow = os.environ.get("GITHUB_WORKFLOW", "retrain.yml")
        
        self.generic_webhook_url = os.environ.get("RETRAIN_WEBHOOK_URL")

    def trigger_github_action(self, model_name: str, reflection_score: float) -> bool:
        """Trigger a GitHub Action via repository_dispatch"""
        if not self.github_token or not self.github_repo:
            logger.warning("GitHub retraining trigger skipped: GITHUB_TOKEN or GITHUB_REPO missing")
            return False
            
        url = f"https://api.github.com/repos/{self.github_repo}/dispatches"
        headers = {
            "Authorization": f"token {self.github_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        payload = {
            "event_type": "reflection_detected",
            "client_payload": {
                "model_name": model_name,
                "reflection_score": reflection_score,
                "timestamp": os.getenv("last_run_ts", "")
            }
        }
        
        try:
            response = requests.post(url, headers=headers, json=payload, timeout=10)
            response.raise_for_status()
            logger.info(f"GitHub Action triggered for {model_name}")
            return True
        except Exception as e:
            logger.error(f"Failed to trigger GitHub Action: {e}")
            return False

    def trigger_generic_webhook(self, model_name: str, metrics: Dict[str, Any]) -> bool:
        """Trigger a generic webhook with metric payload"""
        if not self.generic_webhook_url:
            return False
            
        payload = {
            "action": "retrain",
            "model_name": model_name,
            "metrics": metrics
        }
        
        try:
            response = requests.post(self.generic_webhook_url, json=payload, timeout=10)
            response.raise_for_status()
            logger.info(f"Generic webhook triggered for {model_name}")
            return True
        except Exception as e:
            logger.error(f"Failed to trigger generic webhook: {e}")
            return False

    def run_trigger(self, model_name: str, reflection_score: float, metrics: Dict[str, Any]):
        """Decide and execute triggers"""
        triggered = False
        
        if self.github_repo:
            triggered = self.trigger_github_action(model_name, reflection_score) or triggered
            
        if self.generic_webhook_url:
            triggered = self.trigger_generic_webhook(model_name, metrics) or triggered
            
        return triggered

retraining_service = RetrainingTrigger()
