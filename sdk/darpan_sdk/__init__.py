"""
Darpan SDK - Python client for Darpan ML Monitoring Platform

Usage:
    from darpan_sdk import DarpanMirror
    client = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")
    client.log_reflection(features={"x": 1.0}, prediction=1)
"""

from darpan_sdk.client import DarpanMirror
from darpan_sdk.decorators import monitor
from darpan_sdk.utils import serialize_features

__version__ = "0.1.0"

__all__ = [
    "DarpanMirror",
    "monitor",
    "serialize_features",
]