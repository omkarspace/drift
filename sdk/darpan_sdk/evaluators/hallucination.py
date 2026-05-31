from typing import List, Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult
from darpan_sdk.evaluators.judge import JudgeModel


RUBRIC_HALLUCINATION = """You are detecting hallucinations in a model response.
A hallucination occurs when the response makes claims that cannot be verified by the provided context.
For each claim in the response, check if it is supported by the context.
Score 1.0 if NO hallucinations (fully grounded), 0.0 if any hallucination found.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "...", "hallucinated_claims": []}"""


class HallucinationEvaluator(BaseEvaluator):
    name = "hallucination"
    description = "Detects fabricated or unsupported claims in the response relative to context"

    def __init__(self, threshold: float = 0.8, judge_model: Optional[JudgeModel] = None):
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

        rubric = f"{RUBRIC_HALLUCINATION}\n\nContext: {' '.join(context)}"
        result = await self._judge_model.judge(input, output, rubric)

        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            metadata={
                "hallucinated_claims": result.get("hallucinated_claims", []),
                "context_length": len(context),
            },
            passed=self._make_passed(score),
        )

    def _heuristic(self, output: str, context: List[str]) -> EvalResult:
        if not context:
            return EvalResult(score=0.5, label="warn", explanation="No context provided for hallucination check", passed=False)

        combined = " ".join(context).lower()
        sentences = [s.strip() for s in output.replace("!", ".").replace("?", ".").split(".") if s.strip()]
        supported = 0
        for sentence in sentences:
            words = set(sentence.lower().split())
            overlap = len(words & set(combined.split()))
            if overlap / max(len(words), 1) >= 0.3:
                supported += 1

        score = supported / len(sentences) if sentences else 1.0
        return EvalResult(
            score=score,
            label="pass" if score >= self.threshold else "fail",
            explanation=f"Heuristic: {supported}/{len(sentences)} sentences supported by context",
            metadata={"method": "heuristic"},
            passed=self._make_passed(score),
        )
