import json
import logging
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Dict, List, Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult

logger = logging.getLogger(__name__)


@dataclass
class EvalSuite:
    name: str
    evaluators: List[BaseEvaluator]
    description: str = ""

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "description": self.description,
            "evaluators": [e.to_dict() for e in self.evaluators],
        }


@dataclass
class EvalRunResult:
    suite_name: str
    run_id: str
    timestamp: str
    total_examples: int
    results: List[Dict[str, Any]]
    summary: Dict[str, float]

    def to_dict(self) -> dict:
        return {
            "suite_name": self.suite_name,
            "run_id": self.run_id,
            "timestamp": self.timestamp,
            "total_examples": self.total_examples,
            "results": self.results,
            "summary": self.summary,
        }


class EvalRunner:
    def __init__(self, suite: EvalSuite):
        self.suite = suite

    async def run(
        self,
        examples: List[Dict[str, Any]],
        run_id: Optional[str] = None,
    ) -> EvalRunResult:
        import uuid
        run_id = run_id or str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()

        all_results = []
        for i, example in enumerate(examples):
            example_results = {}
            for evaluator in self.suite.evaluators:
                try:
                    result = await evaluator.evaluate(**example)
                    example_results[evaluator.name] = result.to_dict()
                except Exception as e:
                    logger.error("Eval failed for %s on example %d: %s", evaluator.name, i, e)
                    example_results[evaluator.name] = {
                        "score": 0.0,
                        "label": "error",
                        "explanation": str(e),
                        "passed": False,
                    }
            all_results.append({
                "example_index": i,
                "input": example.get("input", ""),
                "results": example_results,
            })

        summary = self._compute_summary(all_results)

        return EvalRunResult(
            suite_name=self.suite.name,
            run_id=run_id,
            timestamp=timestamp,
            total_examples=len(examples),
            results=all_results,
            summary=summary,
        )

    def _compute_summary(self, all_results: List[Dict]) -> Dict[str, float]:
        metrics = {}
        eval_names = set()
        for example in all_results:
            eval_names.update(example["results"].keys())

        for name in eval_names:
            scores = [
                ex["results"][name]["score"]
                for ex in all_results
                if name in ex["results"]
            ]
            if scores:
                metrics[f"{name}_avg"] = sum(scores) / len(scores)
                metrics[f"{name}_pass_rate"] = sum(
                    1 for s in scores if s >= 0.5
                ) / len(scores)

        metrics["overall_avg"] = (
            sum(v for k, v in metrics.items() if k.endswith("_avg")) / max(
                sum(1 for k in metrics if k.endswith("_avg")), 1
            )
        )

        return metrics

    async def run_and_report(
        self,
        examples: List[Dict[str, Any]],
        output_path: Optional[str] = None,
    ) -> EvalRunResult:
        result = await self.run(examples)

        if output_path:
            with open(output_path, "w") as f:
                json.dump(result.to_dict(), f, indent=2)
            logger.info("Eval report written to %s", output_path)

        return result
