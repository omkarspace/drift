#!/usr/bin/env python3
"""
Health check script for monitoring Darpan services.
"""

import sys
import time
import json
import argparse
from datetime import datetime
from typing import Dict, Any


class HealthChecker:
    """Check health of Darpan services."""
    
    def __init__(self, api_url: str = "http://localhost:8000"):
        self.api_url = api_url
        self.checks = []
    
    def check_api(self) -> Dict[str, Any]:
        """Check if API is responding."""
        try:
            import requests
            start = time.time()
            response = requests.get(f"{self.api_url}/api/v1/health", timeout=5)
            duration = time.time() - start
            
            if response.status_code == 200:
                return {
                    "service": "api",
                    "status": "healthy",
                    "duration_ms": round(duration * 1000, 2),
                    "message": "API responding"
                }
            else:
                return {
                    "service": "api",
                    "status": "unhealthy",
                    "message": f"HTTP {response.status_code}"
                }
        except Exception as e:
            return {
                "service": "api",
                "status": "unhealthy",
                "message": str(e)
            }
    
    def check_database(self) -> Dict[str, Any]:
        """Check database connectivity."""
        try:
            import requests
            response = requests.get(
                f"{self.api_url}/api/v1/health",
                headers={"X-Database-Check": "true"},
                timeout=5
            )
            
            return {
                "service": "database",
                "status": "healthy" if response.status_code == 200 else "unhealthy",
                "message": "Database connected"
            }
        except Exception as e:
            return {
                "service": "database",
                "status": "unhealthy",
                "message": str(e)
            }
    
    def check_models(self) -> Dict[str, Any]:
        """Check if models are healthy."""
        try:
            import requests
            response = requests.get(f"{self.api_url}/api/v1/models", timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "service": "models",
                    "status": "healthy",
                    "count": len(data.get("models", [])),
                    "message": f"{len(data.get('models', []))} models"
                }
            return {
                "service": "models",
                "status": "unhealthy",
                "message": f"HTTP {response.status_code}"
            }
        except Exception as e:
            return {
                "service": "models",
                "status": "unhealthy",
                "message": str(e)
            }
    
    def check_drift(self) -> Dict[str, Any]:
        """Check drift detection."""
        try:
            import requests
            # Get first model to check drift
            models_response = requests.get(f"{self.api_url}/api/v1/models", timeout=5)
            
            if models_response.status_code == 200:
                models = models_response.json().get("models", [])
                if models:
                    drift_response = requests.get(
                        f"{self.api_url}/api/v1/drift/{models[0]['id']}",
                        timeout=5
                    )
                    
                    return {
                        "service": "drift",
                        "status": "healthy" if drift_response.status_code == 200 else "degraded",
                        "message": "Drift detection working"
                    }
            
            return {
                "service": "drift",
                "status": "unknown",
                "message": "No models to check"
            }
        except Exception as e:
            return {
                "service": "drift",
                "status": "unhealthy",
                "message": str(e)
            }
    
    def run_all_checks(self) -> Dict[str, Any]:
        """Run all health checks."""
        checks = [
            self.check_api(),
            self.check_database(),
            self.check_models(),
            self.check_drift()
        ]
        
        healthy = sum(1 for c in checks if c["status"] == "healthy")
        total = len(checks)
        
        overall = "healthy" if healthy == total else "degraded" if healthy > 0 else "unhealthy"
        
        return {
            "timestamp": datetime.now().isoformat(),
            "overall_status": overall,
            "checks": checks,
            "summary": f"{healthy}/{total} services healthy"
        }


def main():
    parser = argparse.ArgumentParser(description="Darpan Health Check")
    parser.add_argument("--url", default="http://localhost:8000", help="API URL")
    parser.add_argument("--json", action="store_true", help="Output JSON")
    
    args = parser.parse_args()
    
    checker = HealthChecker(args.url)
    result = checker.run_all_checks()
    
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"Darpan Health Check - {result['timestamp']}")
        print(f"Overall: {result['overall_status'].upper()}")
        print()
        
        for check in result["checks"]:
            icon = "✅" if check["status"] == "healthy" else "⚠️" if check["status"] == "degraded" else "❌"
            print(f"  {icon} {check['service']}: {check['message']}")
        
        print()
        print(result["summary"])
    
    # Exit with error if unhealthy
    if result["overall_status"] == "unhealthy":
        sys.exit(1)
    elif result["overall_status"] == "degraded":
        sys.exit(2)


if __name__ == "__main__":
    main()