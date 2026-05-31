import logging
import json
import asyncio
from typing import Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)


class AutonomousOrchestrator:
    """
    Autonomous Retraining Orchestrator (ARO) for Darpan.
    Triggers external CI/CD pipelines or manual webhooks when model health is compromised.
    """

    def __init__(self):
        self.history: List[Dict[str, Any]] = []
        self.cooldown_minutes = 60
        self.last_trigger: Dict[str, datetime] = {}

    async def trigger_remediation(
        self, model_id: str, reason: str, metadata: Dict[str, Any]
    ) -> bool:
        """
        Evaluate if remediation is needed and trigger webhooks.
        """
        # 1. Cooldown check
        if self._is_in_cooldown(model_id):
            logger.info(f"Remediation for {model_id} skipped due to cooldown.")
            return False

        logger.warning(
            f"AUTO_REMEDIATION_TRIGGERED: model_id={model_id} reason={reason}"
        )

        # 2. Prepare payload
        payload = {
            "event": "MODEL_RETRAIN_REQUESTED",
            "model_id": model_id,
            "reason": reason,
            "timestamp": datetime.now().isoformat(),
            "metadata": metadata,
            "platform": "Darpan (दर्पण) Reflexive Observer",
        }

        # 3. Trigger (Simulated for this demo, usually calls a configured webhook)
        success = await self._send_webhook(payload)

        if success:
            self.last_trigger[model_id] = datetime.now()
            self.history.append(
                {
                    "model_id": model_id,
                    "timestamp": datetime.now().isoformat(),
                    "reason": reason,
                    "status": "triggered",
                }
            )

        return success

    def _is_in_cooldown(self, model_id: str) -> bool:
        if model_id not in self.last_trigger:
            return False

        elapsed = (datetime.now() - self.last_trigger[model_id]).total_seconds()
        return elapsed < (self.cooldown_minutes * 60)

    async def _send_webhook(self, payload: Dict[str, Any]) -> bool:
        """
        Sends the payload to configured webhooks.
        In 'best for now' mode, we log this and simulate a successful trigger.
        """
        logger.info(f"ORCHESTRATOR_WEBHOOK_PAYLOAD: {json.dumps(payload, indent=2)}")

        # Simulate local retraining task if no webhook is configured
        logger.info("Starting background retraining task simulation...")
        await asyncio.sleep(0.5)

        return True

    def get_history(self) -> List[Dict[str, Any]]:
        return self.history


orchestrator = AutonomousOrchestrator()
