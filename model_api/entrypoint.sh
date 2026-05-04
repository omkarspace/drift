#!/bin/sh
set -e

# If Vault integration is enabled, fetch secrets and store to file
if [ "${VAULT_ENABLED:-false}" = "true" ]; then
  echo "[Vault] Fetching secrets from Vault..."
  python -m model_api.secrets_loader
fi

# Load secrets from file if produced
if [ -f /app/.vault_secrets.env ]; then
  set -a
  . /app/.vault_secrets.env
  set +a
fi

exec "$@"
