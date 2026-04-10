"""
sklearn integration for Darpan SDK.
Provides auto-wrapping for sklearn models.
"""

from typing import Any, Optional
from functools import wraps


class SklearnMirrorWrapper:
    """
    Wrapper for sklearn models that automatically logs reflections.
    """
    
    def __init__(self, model: Any, client: Any, model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id
    
    def predict(self, X: Any) -> Any:
        """Predict and log reflections to Darpan."""
        prediction = self._model.predict(X)
        
        self._client.log_reflection(
            features=_extract_features(X),
            prediction=_extract_prediction_value(prediction),
            model_id=self._model_id,
        )
        
        return prediction
    
    def predict_proba(self, X: Any) -> Any:
        """Predict probabilities and log reflections to Darpan."""
        proba = self._model.predict_proba(X)
        
        self._client.log_reflection(
            features=_extract_features(X),
            prediction={"class_probs": proba[0].tolist() if len(proba) > 0 else []},
            model_id=self._model_id,
        )
        
        return proba
    
    def __call__(self, X: Any) -> Any:
        return self.predict(X)


def _extract_features(X: Any) -> dict:
    """Extract features from various input formats."""
    try:
        import pandas as pd
        if isinstance(X, pd.DataFrame):
            return X.iloc[0].to_dict() if len(X) > 0 else {}
    except ImportError:
        pass
    
    try:
        import numpy as np
        if isinstance(X, np.ndarray):
            return {"features": X.tolist()}
    except ImportError:
        pass
    
    if hasattr(X, 'tolist'):
        return {"features": X.tolist()}
    
    return {"input": str(X)}


def _extract_prediction_value(prediction: Any) -> Any:
    """Extract single prediction value."""
    if hasattr(prediction, '__iter__') and not isinstance(prediction, (str, dict)):
        try:
            return int(prediction[0])
        except (TypeError, IndexError):
            pass
    return prediction


def wrap_sklearn(model: Any, client: Any, model_id: str) -> SklearnMirrorWrapper:
    """
    Wrap an sklearn model to automatically log reflections.
    
    Args:
        model: An sklearn estimator
        client: DarpanMirror instance
        model_id: Model identifier
    
    Returns:
        SklearnMirrorWrapper: Wrapped model
    """
    return SklearnMirrorWrapper(model, client, model_id)