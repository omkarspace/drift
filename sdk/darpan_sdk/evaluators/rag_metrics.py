from typing import List, Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult
from darpan_sdk.evaluators.judge import JudgeModel


RUBRIC_CONTEXT_PRECISION = """Evaluate whether the retrieved context chunks are relevant to answering the question.
High precision means most retrieved chunks are useful for the answer.
Score 1.0 if all chunks are relevant, 0.0 if none are relevant.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}"""

RUBRIC_CONTEXT_RECALL = """Evaluate whether ALL necessary information to answer the question was present in the retrieved context.
High recall means no important information was missing.
Score 1.0 if complete, 0.0 if critical information is missing.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "...", "missing_info": []}"""

RUBRIC_ANSWER_CORRECTNESS = """Compare the generated answer against the ground truth answer.
Score based on factual alignment - do both answers convey the same correct information?
Score 1.0 if fully correct, 0.0 if completely wrong.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}"""


class ContextPrecisionEvaluator(BaseEvaluator):
    name = "context_precision"
    description = "Measures how much of the retrieved context is relevant to the query"

    def __init__(self, threshold: float = 0.6, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(
        self,
        input: str,
        output: str,
        expected_context: Optional[List[str]] = None,
        **kwargs,
    ) -> EvalResult:
        contexts = kwargs.get("retrieval_context") or expected_context or []
        if not contexts:
            return EvalResult(score=0.0, label="fail", explanation="No context provided", passed=False)

        if not self._judge_model:
            relevant = sum(1 for c in contexts if any(w in c.lower() for w in input.lower().split()))
            score = relevant / len(contexts)
            return EvalResult(
                score=score,
                label="pass" if score >= self.threshold else "fail",
                explanation=f"Heuristic: {relevant}/{len(contexts)} chunks contain query terms",
                metadata={"total_chunks": len(contexts), "method": "heuristic"},
                passed=self._make_passed(score),
            )

        result = await self._judge_model.judge(input, output, f"{RUBRIC_CONTEXT_PRECISION}\n\nContexts: {' '.join(contexts)}")
        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            metadata={"total_chunks": len(contexts)},
            passed=self._make_passed(score),
        )


class ContextRecallEvaluator(BaseEvaluator):
    name = "context_recall"
    description = "Measures whether all necessary info was present in retrieved context"

    def __init__(self, threshold: float = 0.6, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(
        self,
        input: str,
        output: str,
        ground_truth: Optional[str] = None,
        expected_context: Optional[List[str]] = None,
        **kwargs,
    ) -> EvalResult:
        contexts = kwargs.get("retrieval_context") or expected_context or []
        gt = kwargs.get("ground_truth") or ground_truth or ""

        if not contexts:
            return EvalResult(score=0.0, label="fail", explanation="No context provided", passed=False)

        if not self._judge_model:
            gt_words = set(gt.lower().split())
            combined = " ".join(contexts).lower()
            covered = sum(1 for w in gt_words if w in combined)
            score = covered / len(gt_words) if gt_words else 0
            return EvalResult(
                score=score,
                label="pass" if score >= self.threshold else "fail",
                explanation=f"Heuristic: {covered}/{len(gt_words)} ground truth words covered",
                metadata={"method": "heuristic"},
                passed=self._make_passed(score),
            )

        rubric = f"{RUBRIC_CONTEXT_RECALL}\n\nGround Truth: {gt}\n\nRetrieved Contexts: {' '.join(contexts)}"
        result = await self._judge_model.judge(input, output, rubric)
        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            metadata={"missing_info": result.get("missing_info", [])},
            passed=self._make_passed(score),
        )


class AnswerCorrectnessEvaluator(BaseEvaluator):
    name = "answer_correctness"
    description = "Measures factual alignment between generated answer and ground truth"

    def __init__(self, threshold: float = 0.6, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(
        self,
        input: str,
        output: str,
        ground_truth: Optional[str] = None,
        **kwargs,
    ) -> EvalResult:
        gt = kwargs.get("ground_truth") or ground_truth or ""

        if not gt:
            return EvalResult(score=0.5, label="warn", explanation="No ground truth provided", passed=False)

        if not self._judge_model:
            gt_words = set(gt.lower().split())
            out_words = set(output.lower().split())
            overlap = len(gt_words & out_words)
            precision = overlap / len(out_words) if out_words else 0
            recall = overlap / len(gt_words) if gt_words else 0
            f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
            return EvalResult(
                score=f1,
                label="pass" if f1 >= self.threshold else "fail",
                explanation=f"Token F1: precision={precision:.3f}, recall={recall:.3f}",
                metadata={"f1_precision": precision, "f1_recall": recall, "method": "heuristic"},
                passed=self._make_passed(f1),
            )

        result = await self._judge_model.judge(input, output, f"{RUBRIC_ANSWER_CORRECTNESS}\n\nGround Truth: {gt}")
        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            passed=self._make_passed(score),
        )
