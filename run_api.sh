#!/usr/bin/env bash
# Start the Darpan FastAPI backend
cd "$(dirname "$0")/model_api"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
