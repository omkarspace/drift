#!/usr/bin/env bash
set -euo pipefail

echo "Verifying core endpoints..."
BASE=http://localhost:8000

echo "- Health endpoint"; curl -sS $BASE/health | head -n 5
echo "- Readiness (if available)"; curl -sS $BASE/health/ready | head -n 5 || true
echo "- API docs"; curl -sS $BASE/docs | head -n 5

echo "Endpoint verification completed."
