# Darpan MCP Server Guide

The Darpan MCP server (`mcp-server/darpan_mcp.py`) exposes 7 tools over the Model Context Protocol so AI agents (Claude Desktop, Cursor, MCP Inspector) can monitor ML models and trigger drift analysis directly.

## Configuration

```bash
export DARPAN_API_URL="http://localhost:8000"
export DARPAN_API_KEY="drp_your_api_key"
```

All requests target `/api/v1/` with `X-API-Key` authentication and clear error reporting when the backend is unreachable or returns a non-2xx response.

## Inspect Locally

```bash
npx @modelcontextprotocol/inspector python mcp-server/darpan_mcp.py
```

## Available Tools

| Tool | Description |
|---|---|
| `darpan_list_reflectors` | List monitored models |
| `darpan_get_fidelity_report` | Fetch latest drift & fidelity report |
| `darpan_trigger_reflection` | Trigger a new drift analysis job |
| `darpan_get_reflection_history` | Query historical drift trends |
| `darpan_get_model_health` | Inspect model health & latency metrics |
| `darpan_get_alerts` | List active alerts |
| `darpan_trigger_retraining` | Trigger automated remediation workflow |
