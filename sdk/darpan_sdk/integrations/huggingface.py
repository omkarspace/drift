"""
HuggingFace integration for Darpan SDK.
Provides auto-wrapping for HuggingFace pipelines.
"""

from typing import Any


class HuggingFaceMirrorWrapper:
    """Wrapper for HuggingFace pipelines that automatically logs reflections."""
    
    def __init__(self, model: Any, client: Any, model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id
    
    def __call__(self, inputs: Any, **kwargs) -> Any:
        """Run inference and log reflections to Darpan."""
        outputs = self._model(inputs, **kwargs)
        
        prediction = _extract_reflection(outputs)
        
        self._client.log_reflection(
            features=_extract_features(inputs),
            prediction=prediction,
            model_id=self._model_id,
        )
        
        return outputs
    
    def predict(self, inputs: Any, **kwargs) -> Any:
        """Alias for __call__."""
        return self(inputs, **kwargs)


def _extract_reflection(outputs: Any) -> Any:
    """Extract reflection from pipeline output."""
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


def wrap_huggingface(pipeline: Any, client: Any, model_id: str) -> HuggingFaceMirrorWrapper:
    """Wrap a HuggingFace pipeline to automatically log reflections."""
    return HuggingFaceMirrorWrapper(pipeline, client, model_id)