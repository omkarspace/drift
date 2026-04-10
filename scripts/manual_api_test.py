"""
API Test Script for Darpan

This script tests the Mirror API endpoints and checks reflection status.
"""

import os
import sys
import time
import requests
import json
from datetime import datetime

API_BASE = os.getenv("API_BASE", "http://localhost:8000")
PROMETHEUS_URL = os.getenv("PROMETHEUS_URL", "http://localhost:9090")


def test_health_endpoints():
    """Test health check endpoints"""
    print("\n" + "="*50)
    print("Testing Health Endpoints")
    print("="*50)
    
    # Test root endpoint
    print("\n[GET] /")
    resp = requests.get(f"{API_BASE}/")
    print(f"  Status: {resp.status_code}")
    print(f"  Response: {resp.json()}")
    
    # Test health endpoint
    print("\n[GET] /health")
    resp = requests.get(f"{API_BASE}/health")
    print(f"  Status: {resp.status_code}")
    print(f"  Response: {resp.json()}")
    
    # Test readiness
    print("\n[GET] /health/ready")
    resp = requests.get(f"{API_BASE}/health/ready")
    print(f"  Status: {resp.status_code}")
    print(f"  Response: {resp.json()}")
    
    # Test model info
    print("\n[GET] /model/info")
    resp = requests.get(f"{API_BASE}/model/info")
    print(f"  Status: {resp.status_code}")
    print(f"  Response: {json.dumps(resp.json(), indent=2)}")


def test_reflection_endpoint():
    """Test reflection (prediction) endpoint with sample data"""
    print("\n" + "="*50)
    print("Testing Reflection Endpoint")
    print("="*50)
    
    # Test with sample data (Iris setosa)
    sample = {
        "sepal_length": 5.1,
        "sepal_width": 3.5,
        "petal_length": 1.4,
        "petal_width": 0.2
    }
    
    print(f"\n[POST] /reflect")
    print(f"  Payload: {json.dumps(sample)}")
    
    resp = requests.post(f"{API_BASE}/reflect", json=sample)
    print(f"  Status: {resp.status_code}")
    
    result = resp.json()
    print(f"  Response: {json.dumps(result, indent=2)}")
    
    if "reflection_id" in result:
        # Test with another sample
        sample2 = {
            "sepal_length": 6.2,
            "sepal_width": 2.9,
            "petal_length": 4.3,
            "petal_width": 1.3
        }
        resp2 = requests.post(f"{API_BASE}/reflect", json=sample2)
        result2 = resp2.json()
        
        # Test feedback (refinement) endpoint
        print("\n[POST] /feedback")
        feedback = {
            "reflection_id": result["reflection_id"],
            "actual": 0  # Setosa
        }
        print(f"  Payload: {json.dumps(feedback)}")
        
        resp = requests.post(f"{API_BASE}/feedback", json=feedback)
        print(f"  Status: {resp.status_code}")
        print(f"  Response: {resp.json()}")
        
    return result.get("reflection_id")


def test_metrics_endpoint():
    """Test Prometheus metrics endpoint"""
    print("\n" + "="*50)
    print("Testing Metrics Endpoint")
    print("="*50)
    
    print(f"\n[GET] /metrics")
    resp = requests.get(f"{API_BASE}/metrics")
    print(f"  Status: {resp.status_code}")
    print(f"  Content-Type: {resp.headers.get('Content-Type')}")
    print(f"  Response length: {len(resp.text)} bytes")
    
    # Parse and display some key metrics
    metrics_text = resp.text
    print("\n  Mirror metrics found:")
    for line in metrics_text.split('\n'):
        if line.startswith('darpan_') and not line.startswith('#'):
            print(f"    {line.split(' ')[0]}")


def check_prometheus_metrics():
    """Check Prometheus for model metrics"""
    print("\n" + "="*50)
    print("Checking Prometheus Metrics")
    print("="*50)
    
    queries = [
        ("darpan_reflect_total", "Total requests"),
        ("darpan_accuracy", "Current accuracy"),
        ("darpan_mirror_differential", "Mirror differential"),
        ("darpan_prediction_reflection", "Prediction reflection"),
        ("darpan_precision", "Precision"),
        ("darpan_recall", "Recall"),
        ("darpan_f1_score", "F1 Score"),
    ]
    
    for query, desc in queries:
        url = f"{PROMETHEUS_URL}/api/v1/query"
        resp = requests.get(url, params={"query": query})
        if resp.status_code == 200:
            data = resp.json()
            if data.get("status") == "success" and data["data"]["result"]:
                result = data["data"]["result"][0]
                value = result["value"][1]
                print(f"\n  {desc} ({query}): {value}")
            else:
                print(f"\n  {desc} ({query}): No data")


def check_alertmanager():
    """Check Alertmanager status"""
    print("\n" + "="*50)
    print("Checking Alertmanager Status")
    print("="*50)
    
    try:
        url = "http://localhost:9093/api/v1/status"
        resp = requests.get(url, timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            print(f"\n  Alertmanager Status: {data['data']['config']['route']['receiver']}")
        else:
            print(f"\n  Alertmanager returned: {resp.status_code}")
    except Exception as e:
        print(f"\n  Alertmanager not available: {e}")


def main():
    print("="*50)
    print("Darpan - Mirror API Test Suite")
    print("="*50)
    print(f"\nAPI Base: {API_BASE}")
    print(f"Prometheus: {PROMETHEUS_URL}")
    
    # Run tests
    test_health_endpoints()
    test_reflection_endpoint()
    test_metrics_endpoint()
    check_prometheus_metrics()
    check_alertmanager()
    
    print("\n" + "="*50)
    print("Test Complete!")
    print("="*50)


if __name__ == "__main__":
    main()
