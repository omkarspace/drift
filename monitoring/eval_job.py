"""
Darpan Eval Job — Scheduled LLM evaluation on production traces.

Runs a periodic eval suite against sampled production LLM calls,
scores them with LLM-as-Judge, tracks results in Prometheus,
and alerts when quality drifts below threshold.
"""

import os
import json
import time
import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

try:
    from prometheus_client import Counter, Gauge, Histogram, start_http_server
    PROMETHEUS_AVAILABLE = True
except ImportError:
    PROMETHEUS_AVAILABLE = False

# Prometheus metrics
EVAL_RUNS_TOTAL = Counter("darpan_eval_runs_total", "Total eval runs", ["suite"])
EVAL_SCORE_GAUGE = Gauge("darpan_eval_score", "Eval score by metric", ["suite", "metric"])
EVAL_PASS_RATE_GAUGE = Gauge("darpan_eval_pass_rate", "Eval pass rate by metric", ["suite", "metric"])
EVAL_LATENCY = Histogram("darpan_eval_latency_seconds", "Eval job latency", ["suite"])


class EvalJobConfig:
    def __init__(
        self,
        api_url: str = "http://localhost:8000",
        api_key: Optional[str] = None,
        suite_name: str = "production_monitor",
        evaluators: Optional[List[str]] = None,
        sample_size: int = 20,
        interval_seconds: int = 3600,
        prometheus_port: int = 8002,
        alert_threshold: float = 0.5,
    ):
        self.api_url = api_url.rstrip("/")
        self.api_key = api_key
        self.suite_name = suite_name
        self.evaluators = evaluators or ["faithfulness", "relevance", "hallucination"]
        self.sample_size = sample_size
        self.interval_seconds = interval_seconds
        self.prometheus_port = prometheus_port
        self.alert_threshold = alert_threshold


class EvalJob:
    def __init__(self, config: EvalJobConfig):
        self.config = config
        self._last_run: Optional[datetime] = None
        self._last_scores: Dict[str, float] = {}

        if PROMETHEUS_AVAILABLE:
            start_http_server(config.prometheus_port)
            logger.info("Prometheus metrics server started on port %d", config.prometheus_port)

    async def fetch_production_traces(self) -> List[Dict[str, Any]]:
        import httpx

        headers = {"Content-Type": "application/json"}
        if self.config.api_key:
            headers["X-API-Key"] = self.config.api_key

        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{self.config.api_url}/api/v1/llm/logs",
                headers=headers,
                params={"limit": self.config.sample_size},
                timeout=10,
            )
            if resp.status_code == 200:
                logs = resp.json()
                cases = []
                for log in logs:
                    if log.get("prompt") and log.get("response"):
                        cases.append({
                            "input": log.get("prompt", ""),
                            "output": log.get("response", ""),
                            "expected_context": [log.get("context", "")] if log.get("context") else None,
                        })
                return cases

        return []

    async def run_once(self) -> Dict[str, Any]:
        start = time.time()

        cases = await self.fetch_production_traces()

        if not cases:
            logger.warning("No production traces to evaluate")
            return {"status": "skipped", "reason": "no_traces"}

        payload = {
            "suite_name": self.config.suite_name,
            "evaluators": self.config.evaluators,
            "cases": cases[: self.config.sample_size],
            "judge_model": os.environ.get("DARPAN_JUDGE_MODEL", "gpt-4o-mini"),
            "threshold": 0.5,
        }

        import httpx

        headers = {"Content-Type": "application/json"}
        if self.config.api_key:
            headers["X-API-Key"] = self.config.api_key

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self.config.api_url}/api/v1/evaluation/run",
                headers=headers,
                json=payload,
                timeout=60,
            )

        elapsed = time.time() - start

        if resp.status_code != 200:
            logger.error("Eval run failed: %s", resp.text)
            return {"status": "error", "message": resp.text}

        result = resp.json()
        summary = result.get("summary", {})

        self._last_run = datetime.now()
        self._last_scores = summary

        # Update Prometheus metrics
        if PROMETHEUS_AVAILABLE:
            EVAL_RUNS_TOTAL.labels(suite=self.config.suite_name).inc()
            for key, value in summary.items():
                EVAL_SCORE_GAUGE.labels(suite=self.config.suite_name, metric=key).set(value)
                if key.endswith("_pass_rate"):
                    EVAL_PASS_RATE_GAUGE.labels(suite=self.config.suite_name, metric=key).set(value)
            EVAL_LATENCY.labels(suite=self.config.suite_name).observe(elapsed)

        # Alert if scores drop below threshold
        alerts = []
        for eval_name in self.config.evaluators:
            avg_key = f"{eval_name}_avg"
            avg_score = summary.get(avg_key, 1.0)
            if avg_score < self.config.alert_threshold:
                alerts.append(f"{eval_name} score {avg_score:.3f} below threshold {self.config.alert_threshold}")

        logger.info(
            "Eval run complete: %d cases, %.2fs, %s",
            len(cases), elapsed,
            f"ALERTS: {alerts}" if alerts else "OK"
        )

        return {
            "status": "success",
            "run_id": result.get("run_id"),
            "cases_evaluated": len(cases),
            "latency_seconds": elapsed,
            "summary": summary,
            "alerts": alerts,
        }

    async def run_loop(self):
        logger.info(
            "Starting eval loop: suite=%s interval=%ds evaluators=%s",
            self.config.suite_name, self.config.interval_seconds, self.config.evaluators,
        )
        while True:
            try:
                result = await self.run_once()
                if result.get("alerts"):
                    logger.warning("Quality alerts: %s", result["alerts"])
            except Exception as e:
                logger.error("Eval run failed: %s", e, exc_info=True)
            await asyncio.sleep(self.config.interval_seconds)

    def get_last_scores(self) -> Dict[str, float]:
        return self._last_scores

    def get_last_run_time(self) -> Optional[datetime]:
        return self._last_run


async def run_once():
    """Entry point for one-shot eval runs (called from monitor_loop or cron)."""
    config = EvalJobConfig(
        api_url=os.environ.get("DARPAN_API_URL", "http://localhost:8000"),
        api_key=os.environ.get("DARPAN_API_KEY"),
        suite_name=os.environ.get("DARPAN_EVAL_SUITE", "production_monitor"),
        evaluators=os.environ.get("DARPAN_EVAL_METRICS", "faithfulness,relevance,hallucination").split(","),
        sample_size=int(os.environ.get("DARPAN_EVAL_SAMPLE_SIZE", "20")),
        alert_threshold=float(os.environ.get("DARPAN_EVAL_THRESHOLD", "0.5")),
    )
    job = EvalJob(config)
    result = await job.run_once()
    print(json.dumps(result, indent=2))
    return result


if __name__ == "__main__":
    import asyncio
    asyncio.run(run_once())
