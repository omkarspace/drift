from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict
from pydantic.alias_generators import to_camel


class PromptCreateRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    name: str = Field(..., description="Unique prompt name")
    description: Optional[str] = Field(None, description="Prompt description")
    template: str = Field(..., description="Initial prompt template")
    tags: Optional[List[str]] = Field(None, description="Tags for categorization")


class PromptVersionCreateRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    template: str = Field(..., description="New prompt template")
    commit_message: Optional[str] = Field(None, description="What changed")
    tags: Optional[List[str]] = Field(None, description="Version tags")
    auto_eval: bool = Field(
        default=True, description="Run evaluators against golden datasets"
    )


class PromptVersionResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    version: int
    template: str
    commit_message: Optional[str] = None
    tags: Optional[List[str]] = None
    created_at: str
    eval_results: Optional[Dict[str, Any]] = None


class PromptResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    name: str
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    current_version: int
    versions: List[PromptVersionResponse]
    created_at: str
    updated_at: str


class PromptSummaryResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    name: str
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    current_version: int
    version_count: int
    created_at: str
    updated_at: str


class PromptDiffRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    prompt_id: str = Field(..., description="Prompt ID")
    from_version: int = Field(..., description="Base version")
    to_version: int = Field(..., description="Target version")


class PromptDiffResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    prompt_id: str
    prompt_name: str
    from_version: int
    to_version: int
    from_template: str
    to_template: str
    additions: List[str]
    removals: List[str]
