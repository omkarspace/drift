from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict
from pydantic.alias_generators import to_camel


class EvalCase(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    input: str = Field(..., description="User input / question")
    output: str = Field(..., description="Model response to evaluate")
    expected_context: Optional[List[str]] = Field(
        None, description="Retrieved context chunks"
    )
    ground_truth: Optional[str] = Field(None, description="Expected correct answer")


class EvalRunRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    suite_name: str = Field(default="default", description="Name of the eval suite")
    evaluators: List[str] = Field(..., description="Evaluator names to run")
    cases: List[EvalCase] = Field(..., description="Test cases to evaluate")
    judge_model: Optional[str] = Field("gpt-4o-mini", description="Judge model to use")
    judge_api_key: Optional[str] = Field(None, description="API key for judge model")
    judge_base_url: Optional[str] = Field(None, description="Base URL for judge API")
    threshold: Optional[float] = Field(0.5, description="Pass/fail threshold")


class EvalDetail(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    score: float
    label: str
    explanation: str
    passed: bool


class EvalCaseResult(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    example_index: int
    input: str
    results: Dict[str, EvalDetail]


class EvalRunResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    run_id: str
    suite_name: str
    timestamp: str
    total_examples: int
    results: List[EvalCaseResult]
    summary: Dict[str, float]


class EvalMetricsResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    evaluators: List[Dict[str, Any]]


class DatasetCreateRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    name: str = Field(..., description="Dataset name")
    description: Optional[str] = Field(None, description="Dataset description")
    cases: List[EvalCase] = Field(
        default_factory=list, description="Initial test cases"
    )


class DatasetCaseAddRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    cases: List[EvalCase] = Field(..., description="Test cases to add")


class DatasetResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    name: str
    description: Optional[str] = None
    case_count: int
    created_at: str
