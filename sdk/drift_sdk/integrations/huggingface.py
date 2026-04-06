"""
HuggingFace integration for Drift SDK.
Provides auto-wrapping for HuggingFace pipelines.
"""

from typing import Any


class HuggingFaceWrapper:
    """Wrapper for HuggingFace pipelines that automatically logs predictions."""
    
    def __init__(self, model: Any, client: Any, model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id
    
    def __call__(self, inputs: Any, **kwargs) -> Any:
        """Run inference and log to Drift."""
        outputs = self._model(inputs, **kwargs)
        
        prediction = _extract_prediction(outputs)
        
        self._client.log_prediction(
            features=_extract_features(inputs),
            prediction=prediction,
            model_id=self._model_id,
        )
        
        return outputs
    
    def predict(self, inputs: Any, **kwargs) -> Any:
        """Alias for __call__."""
        return self(inputs, **kwargs)


def _extract_prediction(outputs: Any) -> Any:
    """Extract prediction from pipeline output."""
    if isinstance(outputs, list) and len(outputs) > 0:
        first = outputs[0]
        if isinstance(first, dict):
            if 'label' in first:
                return first['label']
            if 'generated_text' in first:
                return first['generated_text']
            return str(first)
        return str(first)
    
    if hasattr(outputs, 'tolist'):
        return outputs.tolist()
    
    return str(outputs)


def _extract_features(inputs: Any) -> dict:
    """Extract features from inputs."""
    if isinstance(inputs, str):
        return {"text": inputs}
    
    if isinstance(inputs, list):
        return {"texts": inputs}
    
    if isinstance(inputs, dict):
        return {k: _extract_features(v) for k, v in inputs.items()}
    
    if hasattr(inputs, 'tolist'):
        return {"features": inputs.tolist()}
    
    return {"input": str(inputs)}


def wrap_huggingface(pipeline: Any, client: Any, model_id: str) -> HuggingFaceWrapper:
    """Wrap a HuggingFace pipeline to automatically log predictions."""
    return HuggingFaceWrapper(pipeline, client, model_id)