#!/usr/bin/env bash
set -euo pipefail

SWITCH=${1:-dev}

if [[ "$SWITCH" == "dev" ]]; then
  echo "Starting local development stack (docker-compose.dev.yml) in detached mode..."
  docker compose -f drift/development/docker-compose.dev.yml up -d --build
  echo "Dev stack up. Services:
  - Model API: http://localhost:8000
  - Frontend: http://localhost:3000
  - Prometheus: http://localhost:9090
  - Grafana: http://localhost:3001 (admin/admin)
  - Alertmanager: http://localhost:9093
  - Pushgateway: http://localhost:9091"
else
  echo "Unknown dev run option: $SWITCH"
fi
