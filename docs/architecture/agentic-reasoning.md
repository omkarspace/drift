# The Brain (Agentic Reasoning)

Darpan's intelligent layer - automated root cause analysis, MCP integration, and actionable remediation.

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Drift         │────▶│   LLM Agent     │────▶│   RCA Report   │
│   Detection     │     │   (Reasoning)   │     │   (Human-read) │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                              │
                              ▼
                        ┌─────────────────┐
                        │   MCP Server    │
                        │ (AI ↔ Darpan)   │
                        └─────────────────┘
                              │
                              ▼
                        ┌─────────────────┐
                        │   Remediation   │
                        │   Suggestions   │
                        └─────────────────┘
```

## 1. Automated Root Cause Analysis (RCA)

Use an LLM agent to analyze "drifted slices" and provide human-readable explanations instead of just raw charts.

### Drift Slice Analysis

```python
class RootCauseAnalyzer:
    def __init__(self, llm_client):
        self.llm = llm_client
    
    def analyze_drift(self, drift_result: DriftResult) -> RCAReport:
        """
        Analyze drift and provide RCA in natural language
        """
        # 1. Get feature-level drift scores
        feature_drift = drift_result.features
        
        # 2. Get segment analysis (if available)
        segments = self._analyze_segments(drift_result)
        
        # 3. Query historical patterns
        history = self._get_drift_history(drift_result.model_id)
        
        # 4. Generate RCA using LLM
        prompt = self._build_rca_prompt(
            features=feature_drift,
            segments=segments,
            history=history
        )
        
        analysis = self.llm.complete(prompt)
        
        return RCAReport(
            summary=analysis.summary,
            root_cause=analysis.root_cause,
            impacted_segments=analysis.segments,
            confidence=analysis.confidence,
            recommendations=analysis.recommendations
        )
    
    def _build_rca_prompt(self, features, segments, history) -> str:
        return f"""
        You are a senior ML engineer analyzing model drift.

        ## Feature Drift Scores
        {json.dumps(features, indent=2)}

        ## Segment Analysis
        {json.dumps(segments, indent=2)}

        ## Historical Pattern (last 30 days)
        {json.dumps(history, indent=2)}

        Provide a root cause analysis with:
        1. Summary (2-3 sentences)
        2. Root cause (what likely caused the drift)
        3. Impacted user segments
        4. Confidence score (0-1)
        5. Recommended actions
        """
```

### RCA Report Structure

```python
@dataclass
class RCAReport:
    summary: str                         # "Drift detected in age > 60 segment"
    root_cause: str                      # "Distribution shift in retirement age"
    impacted_segments: list[Segment]     # ["age > 60", "income < 30k"]
    confidence: float                     # 0.85
    recommendations: list[str]           # ["Retrain with recent data"]
    evidence: dict                       # Supporting metrics
    generated_at: datetime
```

### Example Output

```json
{
  "summary": "Drift detected primarily in the 60+ age segment. The retirement feature distribution has shifted significantly since the model was trained.",
  "root_cause": "Company policy changes in Q4 affected retirement age eligibility, causing a 40% increase in the 60-65 age group in production data compared to training data.",
  "impacted_segments": [
    {"segment": "age > 60", "drift_score": 0.45, "proportion": 0.25},
    {"segment": "retirement_status = eligible", "drift_score": 0.38, "proportion": 0.30}
  ],
  "confidence": 0.89,
  "recommendations": [
    "Retrain model with Q4 data",
    "Add retirement_status as explicit feature",
    "Consider separate model for 60+ segment"
  ],
  "evidence": {
    "ks_test_age": 0.45,
    "ks_test_income": 0.12,
    "population_shift": "+40% in 60-65 age group"
  }
}
```

### Integration with Alerts

```python
@router.post("/api/v1/drift/analyze")
async def analyze_drift(model_id: str):
    # Get latest drift result
    drift = get_drift_result(model_id)
    
    # Generate RCA
    analyzer = RootCauseAnalyzer(llm_client=openai_client)
    rca = analyzer.analyze_drift(drift)
    
    # Store and return
    store_rca_report(rca)
    
    return {
        "drift_score": drift.score,
        "rca": rca,
        "actions": [
            {"type": "retrain", "prompt": "Retrain with Q4 data?"},
            {"type": "investigate", "prompt": "Review policy changes?"}
        ]
    }
```

## 2. MCP Server

Implement the Model Context Protocol so other AI agents can query Darpan for model health updates.

### What is MCP?

MCP (Model Context Protocol) is a standardized interface for AI agents to communicate with external tools and data sources.

### Darpan MCP Server

```python
# mcp-server/darpan_mcp.py
from mcp.server import Server
from mcp.types import Tool, Resource
import asyncio

app = Server("darpan-mcp")

@app.list_tools()
async def list_tools():
    return [
        Tool(
            name="get_model_health",
            description="Get current health status of a model",
            inputSchema={
                "type": "object",
                "properties": {
                    "model_id": {"type": "string"}
                }
            }
        ),
        Tool(
            name="get_drift_status",
            description="Get drift detection results for a model",
            inputSchema={
                "type": "object",
                "properties": {
                    "model_id": {"type": "string"},
                    "timeframe": {"type": "string", "enum": ["1h", "24h", "7d"]}
                }
            }
        ),
        Tool(
            name="trigger_retraining",
            description="Trigger model retraining pipeline",
            inputSchema={
                "type": "object",
                "properties": {
                    "model_id": {"type": "string"},
                    "reason": {"type": "string"}
                }
            }
        ),
        Tool(
            name="get_alerts",
            description="Get active alerts for models",
            inputSchema={
                "type": "object",
                "properties": {
                    "severity": {"type": "string", "enum": ["critical", "warning", "info"]}
                }
            }
        )
    ]

@app.call_tool()
async def call_tool(name: str, arguments: dict):
    if name == "get_model_health":
        return await get_model_health(arguments["model_id"])
    elif name == "get_drift_status":
        return await get_drift_status(arguments["model_id"], arguments.get("timeframe"))
    elif name == "trigger_retraining":
        return await trigger_retraining(arguments["model_id"], arguments["reason"])
    elif name == "get_alerts":
        return await get_alerts(arguments.get("severity"))
```

### MCP Server Configuration

```yaml
# mcp-server/config.yaml
server:
  name: darpan-mcp
  version: 1.0.0
  port: 8080

llm:
  provider: openai
  model: gpt-4

darpan:
  api_url: http://localhost:8000
  auth_token: ${DARPAN_TOKEN}

tools:
  - get_model_health
  - get_drift_status
  - trigger_retraining
  - get_alerts
```

### Running the MCP Server

```bash
# Docker
docker run -d -p 8080:8080 -e DARPAN_TOKEN=xxx darpan/mcp-server:latest

# Or directly
python mcp-server/darpan_mcp.py
```

### Using with AI Agents

```python
# Example: Claude Desktop integration
{
  "mcpServers": {
    "darpan": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "-e", "DARPAN_TOKEN=xxx", "darpan/mcp-server"]
    }
  }
}
```

### Available MCP Tools (8 Total)

| Tool | Status | Description |
|------|--------|-------------|
| `darpan_list_reflectors` | ✅ Implemented | List monitored models |
| `darpan_get_fidelity_report` | ✅ Implemented | Get drift report |
| `darpan_trigger_reflection` | ✅ Implemented | Trigger new analysis |
| `darpan_get_reflection_history` | ✅ Implemented | Historical trends |
| `darpan_get_model_health` | ✅ Implemented | Health status + metrics |
| `darpan_get_alerts` | ✅ Implemented | Active alerts filtered |
| `darpan_trigger_retraining` | ✅ Implemented | Trigger GitHub Actions |
| `get_drift_status` | 🔧 Coming Soon | Real-time drift API |

## 3. Actionable Insights

Move from passive monitoring to Remediation, suggesting specific fixes (e.g., "Retrain on Segment X").

### Remediation Engine

```python
class RemediationEngine:
    def __init__(self, darpan_client, llm_client):
        self.darpan = darpan_client
        self.llm = llm_client
    
    def generate_insights(self, drift_result: DriftResult) -> list[Insight]:
        """
        Generate actionable insights from drift analysis
        """
        insights = []
        
        # 1. Check if retraining needed
        if drift_result.overall_score > 0.2:
            insights.append(self._suggest_retraining(drift_result))
        
        # 2. Segment-specific recommendations
        for segment in drift_result.impacted_segments:
            if segment.drift_score > 0.15:
                insights.append(self._suggest_segment_fix(segment))
        
        # 3. Feature engineering suggestions
        features_needing_work = self._identify_problematic_features(drift_result)
        if features_needing_work:
            insights.append(self._suggest_feature_engineering(features_needing_work))
        
        # 4. Data collection suggestions
        insights.append(self._suggest_data_collection(drift_result))
        
        return insights
    
    def _suggest_retraining(self, drift_result) -> Insight:
        """Suggest retraining with specific data"""
        return Insight(
            type="action",
            priority="high",
            title="Retrain Model Recommended",
            description=f"Drift score {drift_result.overall_score:.2f} exceeds threshold 0.2",
            action={
                "type": "retrain",
                "model_id": drift_result.model_id,
                "data_range": "last_30_days",
                "estimated_impact": "15% accuracy improvement",
                "auto_approve": drift_result.overall_score > 0.4
            }
        )
    
    def _suggest_segment_fix(self, segment) -> Insight:
        """Suggest fix for specific segment"""
        return Insight(
            type="action",
            priority="medium",
            title=f"Segment Drift: {segment.name}",
            description=f"Segment '{segment.name}' has drift score {segment.drift_score:.2f}",
            action={
                "type": "retrain_segment",
                "segment": segment.name,
                "focus_on": segment.affected_features
            }
        )
    
    def _suggest_feature_engineering(self, features) -> Insight:
        """Suggest new features"""
        return Insight(
            type="recommendation",
            priority="low",
            title="Consider Feature Engineering",
            description=f"Features {features} show instability",
            suggestions: [
                f"Add derived feature for {f}" for f in features
            ]
        )
```

### Insight Types

```python
from enum import Enum

class InsightType(Enum):
    ACTION = "action"           # Requires user action
    RECOMMENDATION = "recommendation"  # Suggested improvement
    WARNING = "warning"         # Cautionary notice
    INFO = "info"               # Informational

@dataclass
class Insight:
    type: InsightType
    priority: str              # high, medium, low
    title: str
    description: str
    action: dict | None = None
    suggestions: list[str] | None = None
    estimated_impact: str | None = None
```

### Dashboard Integration

```json
{
  "insights": [
    {
      "type": "action",
      "priority": "high",
      "title": "Retrain Model Recommended",
      "description": "Drift score 0.35 exceeds threshold",
      "action": {
        "type": "retrain",
        "label": "Retrain Now",
        "onClick": "trigger-retraining"
      }
    },
    {
      "type": "recommendation",
      "priority": "medium",
      "title": "Segment-Specific Fix",
      "description": "Age > 60 segment shows 45% drift",
      "action": {
        "type": "view_segment",
        "label": "View Details"
      }
    }
  ]
}
```

### Automated Remediation Workflow

```python
async def auto_remediate(drift_result: DriftResult):
    """
    Automated remediation for critical drift
    """
    # 1. Generate insights
    engine = RemediationEngine(darpan_client, llm_client)
    insights = engine.generate_insights(drift_result)
    
    # 2. Check auto-approve
    auto_approve = [i for i in insights if i.action and i.action.get("auto_approve")]
    
    for insight in auto_approve:
        # 3. Trigger retraining
        job = await darpan_client.trigger_retraining(
            model_id=drift_result.model_id,
            reason=insight.description,
            source="auto_remediation"
        )
        
        # 4. Notify
        await alert_manager.notify(
            f"Auto-remediation triggered: {insight.title}",
            channel=Channel.SLACK
        )
    
    return insights
```

### Remediation History

```python
@router.get("/api/v1/remediation/history")
async def get_remediation_history(model_id: str):
    """
    Track all remediation actions taken
    """
    return {
        "remediations": [
            {
                "id": "rem-123",
                "type": "retrain",
                "model_id": "churn-model",
                "triggered_by": "auto_remediation",
                "triggered_at": "2024-01-15T10:00:00Z",
                "completed_at": "2024-01-15T10:45:00Z",
                "result": {
                    "accuracy_before": 0.82,
                    "accuracy_after": 0.91,
                    "drift_before": 0.35,
                    "drift_after": 0.02
                }
            }
        ]
    }
```

## Integration Summary

| Component | Technology | Purpose |
|-----------|------------|---------|
| RCA Agent | OpenAI GPT-4 | Natural language analysis |
| MCP Server | MCP Protocol | AI agent integration |
| Remediation | Custom engine | Actionable insights |
| Automation | Kubernetes Jobs | Auto-remediation |

## Next Steps

1. **RCA Enhancement**: Add more segment analysis
2. **MCP扩展**: Add more tools for AI agents
3. **Auto-remediation**: Broaden automation scope
4. **Feedback Loop**: Track remediation effectiveness