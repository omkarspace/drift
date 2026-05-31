from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class EvalResult:
    score: float
    label: str
    explanation: str
    metadata: Dict[str, Any] = field(default_factory=dict)
    passed: Optional[bool] = None

    def __post_init__(self):
        if self.passed is None:
            self.passed = self.score >= 0.5

    def to_dict(self) -> Dict[str, Any]:
        return {
            "score": self.score,
            "label": self.label,
            "explanation": self.explanation,
            "metadata": self.metadata,
            "passed": self.passed,
        }


class BaseEvaluator(ABC):
    name: str = "base_evaluator"
    description: str = ""

    def __init__(self, threshold: float = 0.5, judge_model: Optional["JudgeModel"] = None):
        self.threshold = threshold
        self._judge_model = judge_model

    @abstractmethod
    async def evaluate(self, input: str, output: str, **kwargs) -> EvalResult:
        ...

    async def evaluate_batch(self, examples: List[Dict[str, Any]]) -> List[EvalResult]:
        return [await self.evaluate(**ex) for ex in examples]

    def _make_passed(self, score: float) -> bool:
        return score >= self.threshold

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "threshold": self.threshold,
        }
