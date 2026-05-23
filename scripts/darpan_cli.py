#!/usr/bin/env python3
"""
Darpan CLI - Command-line interface for the Darpan ML Platform.
"""

import argparse
import json
import sys
import os
from typing import Optional

import requests


class DarpanCLI:
    def __init__(self, api_url: str, api_key: Optional[str] = None):
        self.api_url = api_url.rstrip("/")
        self.api_key = api_key or os.getenv("DARPAN_API_KEY")
        self.headers = {"Content-Type": "application/json"}
        if self.api_key:
            self.headers["Authorization"] = f"Bearer {self.api_key}"

    def _request(self, method: str, path: str, **kwargs) -> dict:
        url = f"{self.api_url}{path}"
        try:
            response = requests.request(method, url, headers=self.headers, **kwargs)
            response.raise_for_status()
            return response.json() if response.content else {}
        except requests.exceptions.ConnectionError:
            print(f"Error: Cannot connect to {self.api_url}", file=sys.stderr)
            sys.exit(1)
        except requests.exceptions.HTTPError as e:
            print(f"Error: {e.response.status_code} - {e.response.text}", file=sys.stderr)
            sys.exit(1)

    # Models
    def list_models(self):
        return self._request("GET", "/api/v1/models")

    def get_model(self, model_id: str):
        return self._request("GET", f"/api/v1/models/{model_id}")

    def create_model(self, name: str, model_type: str, framework: str):
        return self._request("POST", "/api/v1/models", json={
            "name": name,
            "type": model_type,
            "framework": framework
        })

    # Reflections
    def log_reflection(self, model_id: str, prediction: dict, features: dict, actual: Optional[dict] = None):
        return self._request("POST", "/api/v1/reflections", json={
            "model_id": model_id,
            "prediction": prediction,
            "features": features,
            "actual": actual
        })

    def get_reflections(self, model_id: str, limit: int = 100):
        return self._request("GET", f"/api/v1/reflections?model_id={model_id}&limit={limit}")

    # Drift
    def get_drift(self, model_id: str):
        return self._request("GET", f"/api/v1/drift/{model_id}")

    # Alerts
    def list_alerts(self, model_id: Optional[str] = None):
        path = "/api/v1/alerts"
        if model_id:
            path += f"?model_id={model_id}"
        return self._request("GET", path)

    def create_alert(self, model_id: str, message: str, severity: str = "warning"):
        return self._request("POST", "/api/v1/alerts", json={
            "model_id": model_id,
            "message": message,
            "severity": severity
        })

    # Health
    def get_health(self):
        return self._request("GET", "/api/v1/health")

    def get_model_health(self, model_id: str):
        return self._request("GET", f"/api/v1/health/models/{model_id}")

    # API Keys
    def create_api_key(self, name: str, scopes: list):
        return self._request("POST", "/api/v1/api-keys", json={
            "name": name,
            "scopes": scopes
        })

    def list_api_keys(self):
        return self._request("GET", "/api/v1/api-keys")

    # Audit
    def get_audit_log(self, limit: int = 50):
        return self._request("GET", f"/api/v1/audit?limit={limit}")


def main():
    parser = argparse.ArgumentParser(
        description="Darpan CLI - ML observability platform",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  darpan models list
  darpan drift get my-model-id
  darpan health system
  darpan reflection log --model my-model --prediction '{"class": "churn"}' --features '{"age": 35}'
        """
    )

    parser.add_argument("--url", default=os.getenv("DARPAN_API_URL", "http://localhost:8000"),
                        help="API URL (default: http://localhost:8000)")
    parser.add_argument("--key", default=os.getenv("DARPAN_API_KEY"),
                        help="API key")

    subparsers = parser.add_subparsers(dest="command", help="Commands")

    # Models
    models_parser = subparsers.add_parser("models", help="Model operations")
    models_sub = models_parser.add_subparsers(dest="subcommand")
    
    models_list = models_sub.add_parser("list", help="List models")
    models_list.set_defaults(func=lambda args: cli.list_models())
    
    models_get = models_sub.add_parser("get", help="Get model details")
    models_get.add_argument("model_id", help="Model ID")
    models_get.set_defaults(func=lambda args: cli.get_model(args.model_id))
    
    models_create = models_sub.add_parser("create", help="Create model")
    models_create.add_argument("--name", required=True, help="Model name")
    models_create.add_argument("--type", required=True, help="Model type")
    models_create.add_argument("--framework", required=True, help="Framework")
    models_create.set_defaults(func=lambda args: cli.create_model(args.name, args.type, args.framework))

    # Drift
    drift_parser = subparsers.add_parser("drift", help="Drift operations")
    drift_sub = drift_parser.add_subparsers(dest="subcommand")
    
    drift_get = drift_sub.add_parser("get", help="Get drift status")
    drift_get.add_argument("model_id", help="Model ID")
    drift_get.set_defaults(func=lambda args: cli.get_drift(args.model_id))

    # Reflections
    refl_parser = subparsers.add_parser("reflection", help="Reflection operations")
    refl_sub = refl_parser.add_subparsers(dest="subcommand")
    
    refl_log = refl_sub.add_parser("log", help="Log a prediction")
    refl_log.add_argument("--model", required=True, help="Model ID")
    refl_log.add_argument("--prediction", required=True, help="Prediction JSON")
    refl_log.add_argument("--features", required=True, help="Features JSON")
    refl_log.add_argument("--actual", help="Actual JSON")
    refl_log.set_defaults(func=lambda args: cli.log_reflection(
        args.model,
        json.loads(args.prediction),
        json.loads(args.features),
        json.loads(args.actual) if args.actual else None
    ))

    # Health
    health_parser = subparsers.add_parser("health", help="Health operations")
    health_sub = health_parser.add_subparsers(dest="subcommand")
    
    health_system = health_sub.add_parser("system", help="System health")
    health_system.set_defaults(func=lambda args: cli.get_health())
    
    health_model = health_sub.add_parser("model", help="Model health")
    health_model.add_argument("model_id", help="Model ID")
    health_model.set_defaults(func=lambda args: cli.get_model_health(args.model_id))

    # Alerts
    alerts_parser = subparsers.add_parser("alerts", help="Alert operations")
    alerts_sub = alerts_parser.add_subparsers(dest="subcommand")
    
    alerts_list = alerts_sub.add_parser("list", help="List alerts")
    alerts_list.add_argument("--model", help="Filter by model")
    alerts_list.set_defaults(func=lambda args: cli.list_alerts(args.model))

    # Audit
    audit_parser = subparsers.add_parser("audit", help="Audit log")
    audit_parser.add_argument("--limit", type=int, default=50, help="Limit results")
    audit_parser.set_defaults(func=lambda args: cli.get_audit_log(args.limit))

    args = parser.parse_args()
    
    global cli
    cli = DarpanCLI(args.url, args.key)
    
    if args.command is None:
        parser.print_help()
        sys.exit(1)
    
    result = args.func(args)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()