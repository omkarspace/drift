from typing import Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult
from darpan_sdk.evaluators.judge import JudgeModel


RUBRIC_RELEVANCE = """Evaluate whether the response directly addresses the user's input.
A response is relevant if it answers the question or addresses the request without drifting off-topic.
Score 1.0 for fully relevant, 0.0 for completely off-topic.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}"""

RUBRIC_ANSWER_RELEVANCY = """Evaluate whether the answer is relevant to the question.
The answer should directly address what was asked. Consider:
- Does it answer the core question?
- Does it stay on topic?
- Does it provide useful information?
Score 1.0 if perfectly relevant, 0.0 if irrelevant.

Return JSON: {"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}"""


class RelevanceEvaluator(BaseEvaluator):
    name = "relevance"
    description = "Measures how well the response addresses the input"

    def __init__(self, threshold: float = 0.6, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(self, input: str, output: str, **kwargs) -> EvalResult:
        if not self._judge_model:
            return self._heuristic(input, output)

        result = await self._judge_model.judge(input, output, RUBRIC_RELEVANCE)

        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            passed=self._make_passed(score),
        )

    def _heuristic(self, input: str, output: str) -> EvalResult:
        q_words = set(input.lower().split())
        a_words = set(output.lower().split())
        overlap = len(q_words & a_words)
        score = overlap / len(q_words) if q_words else 0
        return EvalResult(
            score=score,
            label="pass" if score >= self.threshold else "fail",
            explanation=f"Heuristic word overlap: {overlap}/{len(q_words)}",
            metadata={"method": "heuristic"},
            passed=self._make_passed(score),
        )


class AnswerRelevancyEvaluator(BaseEvaluator):
    name = "answer_relevancy"
    description = "Evaluates how relevant the answer is to the question (RAGAS-compatible)"

    def __init__(self, threshold: float = 0.6, judge_model: Optional[JudgeModel] = None):
        super().__init__(threshold=threshold, judge_model=judge_model)

    async def evaluate(self, input: str, output: str, **kwargs) -> EvalResult:
        if not self._judge_model:
            q_words = set(input.lower().split())
            a_words = set(output.lower().split())
            overlap = len(q_words & a_words)
            score = overlap / len(q_words) if q_words else 0
            return EvalResult(
                score=score,
                label="pass" if score >= self.threshold else "fail",
                explanation="Heuristic answer relevancy score",
                passed=self._make_passed(score),
            )

        result = await self._judge_model.judge(input, output, RUBRIC_ANSWER_RELEVANCY)
        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            passed=self._make_passed(score),
        )
