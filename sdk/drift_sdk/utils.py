"""
Utilities for serializing features and data.
"""

from typing import Any, Dict, List, Union

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    NUMPY_AVAILABLE = False

try:
    import pandas as pd
    PANDAS_AVAILABLE = True
except ImportError:
    PANDAS_AVAILABLE = False


def serialize_features(
    features: Union[Dict, List, 'np.ndarray', 'pd.DataFrame']
) -> Dict[str, Any]:
    """
    Serialize features to a JSON-serializable dict.
    
    Args:
        features: Input features in various formats
    
    Returns:
        Serialized features as dict
    """
    if isinstance(features, dict):
        return {k: _serialize_value(v) for k, v in features.items()}
    
    if PANDAS_AVAILABLE and isinstance(features, pd.DataFrame):
        if len(features) == 0:
            return {}
        return features.iloc[0].to_dict()
    
    if PANDAS_AVAILABLE and isinstance(features, pd.Series):
        return features.to_dict()
    
    if NUMPY_AVAILABLE and isinstance(features, np.ndarray):
        if features.ndim == 1:
            return {"features": features.tolist()}
        elif features.ndim == 2:
            return {"features": features[0].tolist() if len(features) > 0 else []}
        return {"features": features.tolist()}
    
    if isinstance(features, list):
        if features and isinstance(features[0], dict):
            return features[0] if len(features) == 1 else {"records": features}
        return {"features": features}
    
    return {"value": str(features)}


def _serialize_value(value: Any) -> Any:
    """Serialize a single value to JSON-compatible type."""
    if value is None:
        return None
    
    if NUMPY_AVAILABLE and isinstance(value, (np.integer, np.floating)):
        return value.item()
    
    if isinstance(value, (dict, list, str, int, float, bool)):
        return value
    
    return str(value)


def deserialize_features(
    data: Dict[str, Any],
    as_type: str = "dict"
) -> Union[Dict, List, 'np.ndarray', 'pd.DataFrame']:
    """
    Deserialize features from dict to desired format.
    
    Args:
        data: Serialized features
        as_type: Output type ('dict', 'list', 'numpy', 'pandas')
    
    Returns:
        Features in requested format
    """
    if as_type == "dict":
        return data
    
    if as_type == "list":
        if "features" in data:
            return data["features"]
        return list(data.values())
    
    if as_type == "numpy" and NUMPY_AVAILABLE:
        if "features" in data:
            return np.array(data["features"])
        return np.array(list(data.values()))
    
    if as_type == "pandas" and PANDAS_AVAILABLE:
        return pd.DataFrame([data])
    
    return data