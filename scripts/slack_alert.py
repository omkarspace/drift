
import os
import sys
import json
import requests

WEBHOOK = os.getenv('SLACK_WEBHOOK_URL')

if not WEBHOOK:
    print('SLACK_WEBHOOK_URL not set')
    sys.exit(1)

msg = sys.argv[1] if len(sys.argv) > 1 else 'Hello from ML Monitoring!'

resp = requests.post(WEBHOOK, json={"text": msg}, timeout=5)
print(resp.status_code, resp.text)
