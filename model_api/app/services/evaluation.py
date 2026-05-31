import logging
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


class _InMemoryDatasetStore:
    def __init__(self):
        self._datasets: Dict[str, dict] = {}

    def create(self, name: str, description: Optional[str], cases: List[dict]) -> dict:
        ds_id = str(uuid.uuid4())
        entry = {
            "id": ds_id,
            "name": name,
            "description": description,
            "cases": cases,
            "created_at": datetime.utcnow().isoformat(),
        }
        self._datasets[ds_id] = entry
        return entry

    def get(self, ds_id: str) -> Optional[dict]:
        return self._datasets.get(ds_id)

    def add_cases(self, ds_id: str, cases: List[dict]) -> Optional[dict]:
        ds = self._datasets.get(ds_id)
        if ds is None:
            return None
        ds["cases"].extend(cases)
        return ds

    def list_all(self) -> List[dict]:
        return [
            {
                "id": d["id"],
                "name": d["name"],
                "description": d.get("description"),
                "case_count": len(d["cases"]),
                "created_at": d["created_at"],
            }
            for d in self._datasets.values()
        ]


_dataset_store = _InMemoryDatasetStore()

AVAILABLE_EVALUATORS = [
    {
        "name": "faithfulness",
        "description": "Measures whether response claims are supported by retrieved context",
        "threshold": 0.7,
    },
    {
        "name": "hallucination",
        "description": "Detects fabricated or unsupported claims in the response",
        "threshold": 0.8,
    },
    {
        "name": "relevance",
        "description": "Measures how well the response addresses the input",
        "threshold": 0.6,
    },
    {
        "name": "answer_relevancy",
        "description": "Evaluates answer relevance to question (RAGAS-compatible)",
        "threshold": 0.6,
    },
    {
        "name": "context_precision",
        "description": "Measures how much retrieved context is relevant",
        "threshold": 0.6,
    },
    {
        "name": "context_recall",
        "description": "Measures whether all necessary info was retrieved",
        "threshold": 0.6,
    },
    {
        "name": "answer_correctness",
        "description": "Factual alignment between answer and ground truth",
        "threshold": 0.6,
    },
]


def get_evaluator_list() -> List[Dict[str, Any]]:
    return AVAILABLE_EVALUATORS


def create_dataset(name: str, description: Optional[str], cases: List[dict]) -> dict:
    return _dataset_store.create(name, description, cases)


def get_dataset(ds_id: str) -> Optional[dict]:
    return _dataset_store.get(ds_id)


def add_dataset_cases(ds_id: str, cases: List[dict]) -> Optional[dict]:
    return _dataset_store.add_cases(ds_id, cases)


def list_datasets() -> List[dict]:
    return _dataset_store.list_all()


async def run_evaluation(
    suite_name: str,
    evaluator_names: List[str],
    cases: List[dict],
    judge_model: str = "gpt-4o-mini",
    judge_api_key: Optional[str] = None,
    judge_base_url: Optional[str] = None,
    threshold: float = 0.5,
) -> dict:
    try:
        from darpan_sdk.evaluators import (
            EvalSuite as _EvalSuite,
            EvalRunner as _EvalRunner,
            FaithfulnessEvaluator,
            HallucinationEvaluator,
            RelevanceEvaluator,
            AnswerRelevancyEvaluator,
            ContextPrecisionEvaluator,
            ContextRecallEvaluator,
            AnswerCorrectnessEvaluator,
            OpenAIGuardJudge,
            LocalJudge,
        )
    except ImportError:
        return await _fallback_evaluation(suite_name, evaluator_names, cases)

    evaluator_map = {
        "faithfulness": FaithfulnessEvaluator,
        "hallucination": HallucinationEvaluator,
        "relevance": RelevanceEvaluator,
        "answer_relevancy": AnswerRelevancyEvaluator,
        "context_precision": ContextPrecisionEvaluator,
        "context_recall": ContextRecallEvaluator,
        "answer_correctness": AnswerCorrectnessEvaluator,
    }

    if judge_base_url and "localhost" in judge_base_url:
        judge = LocalJudge(base_url=judge_base_url)
    else:
        judge = OpenAIGuardJudge(
            model=judge_model, api_key=judge_api_key, base_url=judge_base_url
        )

    evaluators = []
    for name in evaluator_names:
        cls = evaluator_map.get(name)
        if cls:
            evaluators.append(cls(threshold=threshold, judge_model=judge))

    if not evaluators:
        return await _fallback_evaluation(suite_name, evaluator_names, cases)

    suite = _EvalSuite(name=suite_name, evaluators=evaluators)
    runner = _EvalRunner(suite)
    result = await runner.run(cases)

    return result.to_dict()


async def _fallback_evaluation(
    suite_name: str,
    evaluator_names: List[str],
    cases: List[dict],
) -> dict:
    all_results = []
    for i, case in enumerate(cases):
        example_results = {}
        for name in evaluator_names:
            if name == "faithfulness":
                context = case.get("expected_context") or []
                combined = " ".join(context).lower()
                out_words = set(case.get("output", "").lower().split())
                overlap = len(out_words & set(combined.split()))
                score = overlap / len(out_words) if out_words else 0
                example_results[name] = {
                    "score": score,
                    "label": "pass" if score >= 0.7 else "fail",
                    "explanation": f"Heuristic overlap: {overlap} words",
                    "passed": score >= 0.7,
                }
            elif name == "relevance":
                q_words = set(case.get("input", "").lower().split())
                a_words = set(case.get("output", "").lower().split())
                overlap = len(q_words & a_words)
                score = overlap / len(q_words) if q_words else 0
                example_results[name] = {
                    "score": score,
                    "label": "pass" if score >= 0.5 else "fail",
                    "explanation": f"Word overlap: {overlap}",
                    "passed": score >= 0.5,
                }
            else:
                example_results[name] = {
                    "score": 0.5,
                    "label": "warn",
                    "explanation": "No judge model configured",
                    "passed": False,
                }
        all_results.append(
            {
                "example_index": i,
                "input": case.get("input", ""),
                "results": example_results,
            }
        )

    summary = {}
    for name in evaluator_names:
        scores = [
            r["results"][name]["score"] for r in all_results if name in r["results"]
        ]
        if scores:
            summary[f"{name}_avg"] = sum(scores) / len(scores)
            summary[f"{name}_pass_rate"] = sum(1 for s in scores if s >= 0.5) / len(
                scores
            )
    summary["overall_avg"] = sum(
        v for k, v in summary.items() if k.endswith("_avg")
    ) / max(sum(1 for k in summary if k.endswith("_avg")), 1)

    return {
        "run_id": str(uuid.uuid4()),
        "suite_name": suite_name,
        "timestamp": datetime.utcnow().isoformat(),
        "total_examples": len(cases),
        "results": all_results,
        "summary": summary,
    }
