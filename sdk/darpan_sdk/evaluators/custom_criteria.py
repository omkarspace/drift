from typing import Optional

from darpan_sdk.evaluators.base import BaseEvaluator, EvalResult
from darpan_sdk.evaluators.judge import JudgeModel


class CustomCriteriaEvaluator(BaseEvaluator):
    name = "custom_criteria"
    description = "Evaluate responses against natural-language criteria (G-Eval style)"

    def __init__(
        self,
        criteria_name: str,
        criteria_description: str,
        scoring_rubric: str,
        threshold: float = 0.5,
        judge_model: Optional[JudgeModel] = None,
    ):
        super().__init__(threshold=threshold, judge_model=judge_model)
        self.criteria_name = criteria_name
        self.criteria_description = criteria_description
        self.scoring_rubric = scoring_rubric
        self.name = f"custom_{criteria_name}"

    async def evaluate(self, input: str, output: str, **kwargs) -> EvalResult:
        rubric = f"""Evaluate the response based on this criteria: {self.criteria_description}

Scoring guidelines:
{self.scoring_rubric}

Return JSON: {{"score": 0.0-1.0, "label": "pass/fail", "explanation": "..."}}"""

        if not self._judge_model:
            return EvalResult(
                score=0.5,
                label="warn",
                explanation="No judge model configured for custom criteria",
                metadata={"criteria": self.criteria_name},
                passed=False,
            )

        result = await self._judge_model.judge(input, output, rubric)
        score = float(result.get("score", 0.5))
        return EvalResult(
            score=score,
            label=result.get("label", "pass" if score >= self.threshold else "fail"),
            explanation=result.get("explanation", ""),
            metadata={"criteria": self.criteria_name},
            passed=self._make_passed(score),
        )

    def to_dict(self) -> dict:
        base = super().to_dict()
        base.update({
            "criteria_name": self.criteria_name,
            "criteria_description": self.criteria_description,
            "scoring_rubric": self.scoring_rubric,
        })
        return base
