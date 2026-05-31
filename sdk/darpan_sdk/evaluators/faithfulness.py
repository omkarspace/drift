from typing import List, Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult
from darpan_sdk.evaluators.judge import JudgeModel


RUBRIC_FAITHFULNESS = """You are evaluating whether a response is faithful to the provided context.
A response is faithful if ALL claims in it can be directly supported by or inferred from the context.
Score 1.0 if fully faithful, 0.0 if any claim contradicts or is unsupported by the context.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}"""


class FaithfulnessEvaluator(BaseEvaluator):
    name = "faithfulness"
    description = "Measures whether the response claims are supported by the retrieved context"

    def __init__(self, threshold: float = 0.7, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(
        self,
        input: str,
        output: str,
        expected_context: Optional[List[str]] = None,
        **kwargs,
    ) -> EvalResult:
        context = kwargs.get("retrieval_context") or expected_context or []

        if not self._judge_model:
            return self._heuristic(output, context)

        rubric = f"{RUBRIC_FAITHFULNESS}\n\nContext: {' '.join(context)}"
        result = await self._judge_model.judge(input, output, rubric)

        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            metadata={"context_length": len(context)},
            passed=self._make_passed(score),
        )

    def _heuristic(self, output: str, context: List[str]) -> EvalResult:
        combined = " ".join(context).lower()
        output_words = set(output.lower().split())
        context_words = set(combined.split())
        overlap = len(output_words & context_words)
        score = overlap / len(output_words) if output_words else 0
        return EvalResult(
            score=score,
            label="pass" if score >= self.threshold else "fail",
            explanation=f"Heuristic overlap: {overlap}/{len(output_words)} words match context",
            metadata={"method": "heuristic"},
            passed=self._make_passed(score),
        )
