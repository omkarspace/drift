import os

def fetch_secrets():
    # Attempt to fetch secrets from Vault if available; otherwise return empty dict
    try:
        from hvac import Client
    except Exception:
        return {}
    vault_addr = os.environ.get('VAULT_ADDR', 'http://vault:8200')
    vault_token = os.environ.get('VAULT_TOKEN', '')
    try:
        client = Client(url=vault_addr, token=vault_token)
        # KV v2 path example; customize as needed
        path = os.environ.get('VAULT_SECRET_PATH', 'secret/mlmonitoring/config')
        secret = client.secrets.kv.v2.read_secret_version(path=path)
        data = secret.get('data', {}).get('data', {})
        return data
    except Exception:
        return {}

def write_env_file():
    data = fetch_secrets()
    if not data:
        return
    env_path = '/app/.vault_secrets.env'
    with open(env_path, 'w') as f:
        for k, v in data.items():
            f.write(f"{k}={v}\n")

if __name__ == '__main__':
    write_env_file()
