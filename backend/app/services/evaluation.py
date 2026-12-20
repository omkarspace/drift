"""
Evaluation service with PostgreSQL/SQLAlchemy persistence for datasets and runs.

Uses `darpan_sdk.evaluators` (LLM-as-judge) when installed and falls back to
deterministic lexical RAG metrics from `app.services.drift.QualityService`.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.services.drift import QualityService

logger = logging.getLogger(__name__)


class _DatasetFallbackStore:
    """In-memory fallback used only when the database is unavailable."""

    def __init__(self) -> None:
        self._datasets: Dict[str, dict] = {}
        self._runs: List[dict] = []

    def create_dataset(self, name: str, description: Optional[str], cases: List[dict]) -> dict:
        ds_id = str(uuid.uuid4())
        entry = {
            "id": ds_id,
            "name": name,
            "description": description,
            "cases": list(cases),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._datasets[ds_id] = entry
        return entry

    def get_dataset(self, ds_id: str) -> Optional[dict]:
        return self._datasets.get(ds_id)

    def add_cases(self, ds_id: str, cases: List[dict]) -> Optional[dict]:
        ds = self._datasets.get(ds_id)
        if ds is None:
            return None
        ds["cases"].extend(cases)
        return ds

    def list_datasets(self) -> List[dict]:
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

    def save_run(self, run: dict) -> dict:
        self._runs.insert(0, run)
        return run

    def list_runs(self, limit: int = 50) -> List[dict]:
        return self._runs[:limit]


_fallback_store = _DatasetFallbackStore()

AVAILABLE_EVALUATORS: List[Dict[str, Any]] = [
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


def _get_db_context():
    """Return (DatabaseManager, EvalDataset, EvalRun) if SQLAlchemy DB is available."""
    try:
        from app.db.database import DatabaseManager
        from app.db.models import EvalDataset, EvalRun

        return DatabaseManager, EvalDataset, EvalRun
    except Exception as exc:
        logger.warning("Evaluation DB persistence unavailable, using fallback store: %s", exc)
        return None


def get_evaluator_list() -> List[Dict[str, Any]]:
    return AVAILABLE_EVALUATORS


def create_dataset(name: str, description: Optional[str], cases: List[dict]) -> dict:
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.create_dataset(name, description, cases)

    DatabaseManager, EvalDataset, _ = db_ctx
    ds_id = str(uuid.uuid4())
    try:
        with DatabaseManager.get_session() as session:
            record = EvalDataset(
                id=ds_id,
                name=name,
                description=description,
                cases=list(cases),
            )
            session.add(record)
            session.flush()
            return {
                "id": record.id,
                "name": record.name,
                "description": record.description,
                "cases": record.cases or [],
                "created_at": record.created_at.isoformat(),
            }
    except Exception as exc:
        logger.warning("DB create_dataset failed, falling back to memory: %s", exc)
        return _fallback_store.create_dataset(name, description, cases)


def get_dataset(ds_id: str) -> Optional[dict]:
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.get_dataset(ds_id)

    DatabaseManager, EvalDataset, _ = db_ctx
    try:
        with DatabaseManager.get_session() as session:
            record = session.query(EvalDataset).filter(EvalDataset.id == ds_id).first()
            if not record:
                return _fallback_store.get_dataset(ds_id)
            return {
                "id": record.id,
                "name": record.name,
                "description": record.description,
                "cases": record.cases or [],
                "created_at": record.created_at.isoformat(),
            }
    except Exception as exc:
        logger.warning("DB get_dataset failed, checking fallback store: %s", exc)
        return _fallback_store.get_dataset(ds_id)


def add_dataset_cases(ds_id: str, cases: List[dict]) -> Optional[dict]:
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.add_cases(ds_id, cases)

    DatabaseManager, EvalDataset, _ = db_ctx
    try:
        with DatabaseManager.get_session() as session:
            record = session.query(EvalDataset).filter(EvalDataset.id == ds_id).first()
            if not record:
                return _fallback_store.add_cases(ds_id, cases)
            updated = list(record.cases or []) + list(cases)
            record.cases = updated
            session.flush()
            return {
                "id": record.id,
                "name": record.name,
                "description": record.description,
                "cases": updated,
                "created_at": record.created_at.isoformat(),
            }
    except Exception as exc:
        logger.warning("DB add_dataset_cases failed, using fallback store: %s", exc)
        return _fallback_store.add_cases(ds_id, cases)


def list_datasets() -> List[dict]:
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.list_datasets()

    DatabaseManager, EvalDataset, _ = db_ctx
    try:
        with DatabaseManager.get_session() as session:
            records = (
                session.query(EvalDataset)
                .order_by(EvalDataset.created_at.desc())
                .all()
            )
            return [
                {
                    "id": r.id,
                    "name": r.name,
                    "description": r.description,
                    "case_count": len(r.cases or []),
                    "created_at": r.created_at.isoformat(),
                }
                for r in records
            ]
    except Exception as exc:
        logger.warning("DB list_datasets failed, using fallback store: %s", exc)
        return _fallback_store.list_datasets()


def _persist_run(result: dict, dataset_id: Optional[str] = None) -> dict:
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.save_run(result)

    DatabaseManager, _, EvalRun = db_ctx
    try:
        with DatabaseManager.get_session() as session:
            record = EvalRun(
                id=result.get("run_id") or result.get("id") or str(uuid.uuid4()),
                dataset_id=dataset_id,
                suite_name=result["suite_name"],
                evaluators=list(result.get("evaluators", [])),
                summary_scores=dict(result.get("summary") or result.get("summary_scores") or {}),
                results=list(result.get("results", [])),
                total_cases=int(result.get("total_examples") or result.get("total_cases") or 0),
                passed_cases=int(result.get("passed_cases", 0)),
                pass_rate=float(result.get("pass_rate", 0.0)),
            )
            session.add(record)
            session.flush()
    except Exception as exc:
        logger.warning("DB persist_run failed, storing in fallback memory: %s", exc)
        _fallback_store.save_run(result)
    return result


def list_runs(limit: int = 50) -> List[dict]:
    """Return recent persisted evaluation runs ordered newest-first."""
    db_ctx = _get_db_context()
    if db_ctx is None:
        return _fallback_store.list_runs(limit=limit)

    DatabaseManager, _, EvalRun = db_ctx
    try:
        with DatabaseManager.get_session() as session:
            records = (
                session.query(EvalRun)
                .order_by(EvalRun.created_at.desc())
                .limit(limit)
                .all()
            )
            return [
                {
                    "id": r.id,
                    "dataset_id": r.dataset_id,
                    "suite_name": r.suite_name,
                    "evaluators": r.evaluators or [],
                    "summary_scores": r.summary_scores or {},
                    "results": r.results or [],
                    "total_cases": r.total_cases,
                    "passed_cases": r.passed_cases,
                    "pass_rate": r.pass_rate,
                    "created_at": r.created_at.isoformat(),
                }
                for r in records
            ]
    except Exception as exc:
        logger.warning("DB list_runs failed, using fallback store: %s", exc)
        return _fallback_store.list_runs(limit=limit)


async def run_evaluation(
    suite_name: str,
    evaluator_names: List[str],
    cases: List[dict],
    judge_model: str = "gpt-4o-mini",
    judge_api_key: Optional[str] = None,
    judge_base_url: Optional[str] = None,
    threshold: float = 0.5,
    dataset_id: Optional[str] = None,
) -> dict:
    """Execute an evaluation suite (LLM-as-judge or lexical fallback) and persist the run."""
    result: Optional[dict] = None
    try:
        from darpan_sdk.evaluators import (
            AnswerCorrectnessEvaluator,
            AnswerRelevancyEvaluator,
            ContextPrecisionEvaluator,
            ContextRecallEvaluator,
            EvalRunner as _EvalRunner,
            EvalSuite as _EvalSuite,
            FaithfulnessEvaluator,
            HallucinationEvaluator,
            LocalJudge,
            OpenAIGuardJudge,
            RelevanceEvaluator,
        )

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

        evaluators = [
            evaluator_map[name](threshold=threshold, judge_model=judge)
            for name in evaluator_names
            if name in evaluator_map
        ]

        if evaluators:
            suite = _EvalSuite(name=suite_name, evaluators=evaluators)
            runner = _EvalRunner(suite)
            sdk_result = await runner.run(cases)
            result = sdk_result.to_dict()
            result.setdefault("id", str(uuid.uuid4()))
            result.setdefault("evaluators", evaluator_names)
            result.setdefault("created_at", datetime.now(timezone.utc).isoformat())
    except ImportError:
        logger.info("darpan_sdk.evaluators not installed; using deterministic lexical evaluation")

    if result is None:
        result = await _fallback_evaluation(suite_name, evaluator_names, cases, threshold)

    return _persist_run(result, dataset_id=dataset_id)


async def _fallback_evaluation(
    suite_name: str,
    evaluator_names: List[str],
    cases: List[dict],
    threshold: float = 0.5,
) -> dict:
    """Deterministic lexical RAG evaluation using QualityService."""
    all_results: List[dict] = []
    metric_totals: Dict[str, List[float]] = {name: [] for name in evaluator_names}
    passed_cases = 0

    for i, case in enumerate(cases):
        question = case.get("input") or case.get("question") or ""
        contexts = case.get("expected_context") or case.get("contexts") or []
        answer = case.get("output") or case.get("answer") or ""
        ground_truth = case.get("expected_output") or case.get("ground_truth") or ""

        rag_scores = QualityService.evaluate_rag_metrics(
            question=question,
            contexts=contexts,
            answer=answer,
            ground_truth=ground_truth or None,
        )

        case_scores: Dict[str, dict] = {}
        case_passed = True
        for name in evaluator_names:
            if name == "faithfulness":
                score = rag_scores["faithfulness"]
            elif name == "hallucination":
                score = round(1.0 - rag_scores["faithfulness"], 4)
            elif name in {"relevance", "answer_relevancy"}:
                score = rag_scores["answer_relevance"]
            elif name == "context_precision":
                score = rag_scores["context_precision"]
            elif name == "context_recall":
                score = rag_scores["context_recall"]
            elif name == "answer_correctness":
                score = QualityService.evaluate_factual_consistency(
                    answer, ground_truth or " ".join(contexts)
                )
            else:
                score = 0.0

            is_pass = score >= threshold if name != "hallucination" else score <= (1.0 - threshold)
            if not is_pass:
                case_passed = False

            metric_totals[name].append(score)
            case_scores[name] = {
                "score": score,
                "label": "pass" if is_pass else "fail",
                "explanation": f"Computed via deterministic lexical fallback ({name}={score:.4f}).",
                "passed": is_pass,
            }

        if case_passed:
            passed_cases += 1

        all_results.append(
            {
                "example_index": i,
                "input": question,
                "results": case_scores,
            }
        )

    total_cases = len(cases)
    summary_scores = {
        name: round(sum(vals) / len(vals), 4) if vals else 0.0
        for name, vals in metric_totals.items()
    }
    run_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()

    return {
        "run_id": run_id,
        "id": run_id,
        "suite_name": suite_name,
        "evaluators": evaluator_names,
        "timestamp": now_iso,
        "created_at": now_iso,
        "total_examples": total_cases,
        "total_cases": total_cases,
        "passed_cases": passed_cases,
        "pass_rate": round(passed_cases / total_cases, 4) if total_cases else 0.0,
        "results": all_results,
        "summary": summary_scores,
        "summary_scores": summary_scores,
    }
