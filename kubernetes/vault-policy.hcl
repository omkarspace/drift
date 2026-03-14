# Vault Policy for ML Monitoring
# This policy defines access to secrets in Vault

# Enable secrets engine at secret/
path "secret/data/ml-monitoring/*" {
  capabilities = ["read"]
}

# For KV v2
path "secret/data/ml-monitoring/api-keys" {
  capabilities = ["read"]
}

path "secret/data/ml-monitoring/database" {
  capabilities = ["read"]
}

path "secret/data/ml-monitoring/redis" {
  capabilities = ["read"]
}

path "secret/data/ml-monitoring/alerts" {
  capabilities = ["read"]
}
