from pydantic import BaseModel, Field
from typing import Optional


class AlertResponse(BaseModel):
    id: int
    alert_name: str
    severity: str
    message: str
    metric_name: Optional[str] = None
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    status: str
    fired_at: str
    acknowledged_at: Optional[str] = None
    resolved_at: Optional[str] = None
    notified_channels: Optional[str] = None


class AlertCreateRequest(BaseModel):
    alert_name: str = Field(..., min_length=1, max_length=100)
    severity: str = Field(..., pattern="^(info|warning|critical)$")
    message: str = Field(..., min_length=1)
    metric_name: Optional[str] = None
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    notified_channels: Optional[str] = None


class AlertRuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    metric_name: str
    condition: str
    threshold: float
    severity: str
    channels: Optional[str] = None
    is_active: bool
    created_at: str


class AlertRuleCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    metric_name: str = Field(..., min_length=1, max_length=100)
    condition: str = Field(..., pattern="^(>|<|>=|<=|=)$")
    threshold: float
    severity: str = Field(default="warning", pattern="^(info|warning|critical)$")
    channels: Optional[str] = None
