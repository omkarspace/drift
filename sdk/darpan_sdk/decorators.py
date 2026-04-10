"""
Decorators for monitoring model reflections with Darpan.
"""

import functools
import logging
from typing import Any, Callable, Optional

logger = logging.getLogger(__name__)


class monitor:
    """
    Decorator to automatically log reflections to Darpan.
    
    Usage:
        @monitor(api_url="http://localhost:8000", model_id="my-model")
        def predict(features):
            return model.predict(features)
    """

    def __init__(
        self,
        api_url: str = "http://localhost:8000",
        model_id: str = "default",
        api_key: Optional[str] = None,
    ):
        self.api_url = api_url
        self.model_id = model_id
        self.api_key = api_key
        self._client = None

    def _get_client(self):
        """Lazy-load the DarpanMirror."""
        if self._client is None:
            from darpan_sdk import DarpanMirror
            self._client = DarpanMirror(
                api_url=self.api_url,
                model_id=self.model_id,
                api_key=self.api_key,
                async_mode=True,
            )
        return self._client

    def __call__(self, func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            
            try:
                features = kwargs.get('features')
                if features is None and args:
                    features = args[0]
                
                if features is not None:
                    client = self._get_client()
                    client.log_reflection(
                        features=features,
                        prediction=result,
                        model_id=self.model_id,
                    )
            except Exception as e:
                logger.warning(f"Failed to log reflection to Darpan: {e}")
            
            return result
        
        return wrapper


def track_reflection(
    api_url: str = "http://localhost:8000",
    model_id: str = "default",
    features_arg: int = 0,
    result_arg: int = 0,
):
    """
    Decorator factory for more control over reflection tracking.
    
    Args:
        api_url: Darpan API URL
        model_id: Model identifier
        features_arg: Index of features argument (default: 0)
        result_arg: Index of result to track (default: 0 - assumes single return)
    
    Usage:
        @track_reflection(model_id="fraud-detector", features_arg=0)
        def predict(features):
            return model.predict(features)
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            
            try:
                from darpan_sdk import DarpanMirror
                
                features = args[features_arg] if features_arg < len(args) else kwargs.get('features')
                
                prediction = result[result_arg] if isinstance(result, (list, tuple)) else result
                
                client = DarpanMirror(
                    api_url=api_url,
                    model_id=model_id,
                    async_mode=True,
                )
                client.log_reflection(
                    features=features,
                    prediction=prediction,
                )
            except Exception as e:
                logger.warning(f"Failed to track reflection: {e}")
            
            return result
        
        return wrapper
    return decorator