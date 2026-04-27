#!/usr/bin/env bash
set -euo pipefail

echo "[dev-start] Booting development stack (docker-compose) ..."

# Ensure docker is available
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed or not in PATH. Aborting."
  exit 1
fi

# Start the stack with the canonical development configuration
docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d --build

echo "[dev-start] Waiting for services to become healthy..."

# Simple readiness checks (best-effort)
set +e
for i in {1..30}; do
  if curl -sS http://localhost:8000/health >/dev/null 2>&1; then
    echo "[dev-start] Model API health check passed."
    break
  fi
  sleep 2
done
set -e

echo "[dev-start] Dev stack should be up now. Access:"
echo "  Model API: http://localhost:8000/docs (Swagger)"
echo "  Frontend:  http://localhost:3000/"
