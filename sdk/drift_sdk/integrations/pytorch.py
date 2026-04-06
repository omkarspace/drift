"""
PyTorch integration for Drift SDK.
Provides auto-wrapping for PyTorch models.
"""

from typing import Any


class PyTorchWrapper:
    """Wrapper for PyTorch models that automatically logs predictions."""
    
    def __init__(self, model: Any, client: Any, model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id
        self._model.eval()
    
    def predict(self, X: Any) -> Any:
        """Predict and log to Drift."""
        import torch
        with torch.no_grad():
            if isinstance(X, torch.Tensor):
                output = self._model(X)
            else:
                output = self._model(**X) if isinstance(X, dict) else self._model(X)
        
        if hasattr(output, 'logits'):
            prediction = output.logits.argmax(dim=-1).item()
        elif hasattr(output, 'item'):
            prediction = output.item()
        else:
            prediction = output.tolist() if hasattr(output, 'tolist') else str(output)
        
        self._client.log_prediction(
            features=_extract_features(X),
            prediction=prediction,
            model_id=self._model_id,
        )
        
        return output
    
    def __call__(self, X: Any) -> Any:
        return self.predict(X)


def _extract_features(X: Any) -> dict:
    """Extract features from various input formats."""
    import torch
    
    if isinstance(X, torch.Tensor):
        return {"features": X.cpu().numpy().tolist()}
    
    if hasattr(X, 'tolist'):
        return {"features": X.tolist()}
    
    if isinstance(X, dict):
        return {k: _extract_features(v) for k, v in X.items()}
    
    return {"input": str(X)}


def wrap_pytorch(model: Any, client: Any, model_id: str) -> PyTorchWrapper:
    """Wrap a PyTorch model to automatically log predictions."""
    return PyTorchWrapper(model, client, model_id)