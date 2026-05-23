"""
Darpan - ML Observability Platform

Zero-config SDK for monitoring model drift, quality metrics, and automated remediation.
"""

__version__ = "1.0.0"
__author__ = "Darpan AI"
__license__ = "MIT"

from darpan_sdk.client import DarpanMirror
from darpan_sdk.auto_patch import init as _init, Darpan as _Darpan

init = _init
Darpan = _Darpan

__all__ = ["DarpanMirror", "Darpan", "init", "__version__"]