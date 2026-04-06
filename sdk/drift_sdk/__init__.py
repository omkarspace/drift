"""
Drift SDK - Python client for Drift ML Monitoring Platform

Usage:
    from drift_sdk import DriftClient
    client = DriftClient(api_url="http://localhost:8000", model_id="my-model")
    client.log_prediction(features={"x": 1.0}, prediction=1)
"""

from drift_sdk.client import DriftClient
from drift_sdk.decorators import monitor
from drift_sdk.utils import serialize_features

__version__ = "0.1.0"

__all__ = [
    "DriftClient",
    "monitor",
    "serialize_features",
]