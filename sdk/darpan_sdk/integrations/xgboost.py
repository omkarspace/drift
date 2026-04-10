"""
XGBoost integration for Darpan SDK.
Provides auto-wrapping for XGBoost models.
"""

from typing import Any


class XGBoostMirrorWrapper:
    """Wrapper for XGBoost models that automatically logs reflections."""
    
    def __init__(self, model: Any, client: Any, model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id
    
    def predict(self, X: Any) -> Any:
        """Predict and log reflections to Darpan."""
        prediction = self._model.predict(X)
        
        self._client.log_reflection(
            features=_extract_features(X),
            prediction=int(prediction[0]) if hasattr(prediction, '__getitem__') else int(prediction),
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


def wrap_xgboost(model: Any, client: Any, model_id: str) -> XGBoostMirrorWrapper:
    """Wrap an XGBoost model to automatically log reflections."""
    return XGBoostMirrorWrapper(model, client, model_id)