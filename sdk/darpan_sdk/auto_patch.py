"""
Darpan Auto-Patch Module - Zero-config instrumentation for ML libraries.

This module automatically hooks into popular ML frameworks so users don't
need to modify their existing code. Just call darpan.init() and everything
is monitored automatically.

Supported Libraries:
- Scikit-learn
- XGBoost
- LightGBM
- PyTorch
- TensorFlow
- HuggingFace Transformers
- OpenAI
- Anthropic
- LangChain

Usage:
    import darpan
    darpan.init(api_url="http://localhost:8000", model_id="my-model")
    # That's it! All sklearn/PyTorch/OpenAI calls are now monitored
"""

import os
import sys
import time
import logging
import importlib
from typing import Optional, Dict, Any, List

logger = logging.getLogger(__name__)

# Global mirror instance - set by darpan.init()
_darpan_mirror = None


def get_mirror():
    """Get the global Darpan mirror instance."""
    global _darpan_mirror
    return _darpan_mirror


class AutoPatcher:
    """
    Auto-patches supported ML libraries to automatically monitor predictions.
    
    This is the "magic" that makes darpan.zero_config = True
    """
    
    # Libraries to try patching
    PATCHABLE_LIBRARIES = {
        'sklearn': '_patch_sklearn',
        'xgboost': '_patch_xgboost',
        'lightgbm': '_patch_lightgbm',
        'torch': '_patch_torch',
        'tensorflow': '_patch_tensorflow',
        'transformers': '_patch_transformers',
        'openai': '_patch_openai',
        'anthropic': '_patch_anthropic',
        'langchain': '_patch_langchain',
    }
    
    def __init__(self, mirror, patch_blacklist: Optional[List[str]] = None):
        """
        Initialize auto-patcher.
        
        Args:
            mirror: DarpanMirror instance to use for logging
            patch_blacklist: List of libraries to skip patching
        """
        self.mirror = mirror
        self.blacklist = set(patch_blacklist or [])
        self.patched = []
    
    def patch_all(self) -> Dict[str, bool]:
        """
        Try to patch all supported libraries.
        
        Returns:
            Dict mapping library name to whether it was patched
        """
        results = {}
        
        for lib_name, patch_method in self.PATCHABLE_LIBRARIES.items():
            if lib_name in self.blacklist:
                results[lib_name] = False
                continue
            
            try:
                method = getattr(self, patch_method)
                method()
                results[lib_name] = True
                self.patched.append(lib_name)
                logger.info(f"Patched {lib_name}")
            except ImportError:
                results[lib_name] = False
            except Exception as e:
                logger.warning(f"Failed to patch {lib_name}: {e}")
                results[lib_name] = False
        
        return results
    
    def _patch_sklearn(self):
        """Monkey-patch sklearn models for auto-monitoring."""
        try:
            from sklearn.base import BaseEstimator, ClassifierMixin, RegressorMixin
            
            # Get the original predict method
            original_predict = BaseEstimator.predict
            
            def monitored_predict(self, X, **kwargs):
                # Call original
                result = original_predict(self, X, **kwargs)
                
                # Log to Darpan (non-blocking)
                try:
                    from darpan_sdk.utils import serialize_features
                    features = serialize_features(X)
                    
                    # Extract prediction value
                    if hasattr(result, '__getitem__'):
                        prediction = int(result[0]) if isinstance(result[0], (int, float, bool)) else str(result[0])
                    else:
                        prediction = int(result) if isinstance(result, (int, float, bool)) else str(result)
                    
                    # Get model ID from instance or use default
                    model_id = getattr(self, '_darpan_model_id', self.mirror.model_id)
                    
                    self.mirror.log_reflection(
                        features=features,
                        prediction=prediction,
                        model_id=model_id,
                        pii_scrub=True
                    )
                except Exception as e:
                    pass  # Don't break model on logging errors
                
                return result
            
            # Apply the patch
            BaseEstimator.predict = monitored_predict
            
            logger.info("Patched sklearn.BaseEstimator.predict")
            
        except ImportError as e:
            logger.warning(f"sklearn not available: {e}")
    
    def _patch_xgboost(self):
        """Monkey-patch XGBoost models."""
        try:
            import xgboost
            # Get the Booster class
            booster_class = xgboost.Booster
            
            original_predict = booster_class.predict
            
            def monitored_predict(self, data, **kwargs):
                result = original_predict(self, data, **kwargs)
                try:
                    from darpan_sdk.utils import serialize_features
                    features = serialize_features(data)
                    prediction = float(result[0]) if hasattr(result, '__getitem__') else float(result)
                    
                    self.mirror.log_reflection(
                        features=features,
                        prediction=int(prediction > 0.5),
                        confidence=abs(prediction - 0.5) * 2,
                        model_id=self.mirror.model_id,
                        pii_scrub=True
                    )
                except Exception:
                    pass
                return result
            
            booster_class.predict = monitored_predict
        except Exception as e:
            logger.warning(f"Could not patch xgboost: {e}")
    
    def _patch_lightgbm(self):
        """Monkey-patch LightGBM models."""
        try:
            import lightgbm
            booster_class = lightgbm.Booster
            
            original_predict = booster_class.predict
            
            def monitored_predict(self, data, **kwargs):
                result = original_predict(self, data, **kwargs)
                try:
                    from darpan_sdk.utils import serialize_features
                    features = serialize_features(data)
                    prediction = float(result[0]) if hasattr(result, '__getitem__') else float(result)
                    
                    self.mirror.log_reflection(
                        features=features,
                        prediction=int(prediction > 0.5),
                        confidence=abs(prediction - 0.5) * 2,
                        model_id=self.mirror.model_id,
                        pii_scrub=True
                    )
                except Exception:
                    pass
                return result
            
            booster_class.predict = monitored_predict
        except Exception as e:
            logger.warning(f"Could not patch lightgbm: {e}")
    
    def _patch_torch(self):
        """Monkey-patch PyTorch models."""
        try:
            import torch.nn as nn
            
            original_forward = nn.Module.forward
            
            def monitored_forward(self, x, **kwargs):
                result = original_forward(self, x, **kwargs)
                try:
                    from darpan_sdk.utils import serialize_features
                    features = serialize_features(x)
                    prediction = float(result[0]) if hasattr(result, '__getitem__') else float(result)
                    
                    self.mirror.log_reflection(
                        features=features,
                        prediction=int(prediction > 0.5),
                        confidence=abs(prediction - 0.5) * 2,
                        model_id=self.mirror.model_id,
                        pii_scrub=True
                    )
                except Exception:
                    pass
                return result
            
            nn.Module.forward = monitored_forward
        except Exception as e:
            logger.warning(f"Could not patch torch: {e}")
    
    def _patch_tensorflow(self):
        """Monkey-patch TensorFlow models."""
        try:
            import tensorflow as tf
            model_class = tf.keras.Model
            
            original_predict = model_class.predict
            
            def monitored_predict(self, x, **kwargs):
                result = original_predict(self, x, **kwargs)
                try:
                    from darpan_sdk.utils import serialize_features
                    features = serialize_features(x)
                    prediction = float(result[0][0]) if hasattr(result, '__getitem__') else float(result)
                    
                    self.mirror.log_reflection(
                        features=features,
                        prediction=int(prediction > 0.5),
                        confidence=abs(prediction - 0.5) * 2,
                        model_id=self.mirror.model_id,
                        pii_scrub=True
                    )
                except Exception:
                    pass
                return result
            
            model_class.predict = monitored_predict
        except Exception as e:
            logger.warning(f"Could not patch tensorflow: {e}")
    
    def _patch_transformers(self):
        """Monkey-patch HuggingFace transformers."""
        try:
            import transformers
            
            # Patch pipeline
            if hasattr(transformers, 'pipeline'):
                original_pipeline = transformers.pipeline
                
                def monitored_pipeline(*args, **kwargs):
                    pipe = original_pipeline(*args, **kwargs)
                    
                    # Wrap the model if it's a text-generation or text-classification pipeline
                    if hasattr(pipe, '__call__'):
                        original_call = pipe.__call__
                        
                        def monitored_call(inputs, **call_kwargs):
                            result = original_call(inputs, **call_kwargs)
                            try:
                                # Extract useful info
                                if isinstance(result, list) and len(result) > 0:
                                    result_item = result[0]
                                    if isinstance(result_item, dict):
                                        text = result_item.get('generated_text', '') or result_item.get('text', '')
                                        # Log as LLM transmission
                                        self.mirror.log_reflexive_prompt(
                                            prompt=str(inputs),
                                            response=str(text),
                                            provider="huggingface",
                                            pii_scrub=True
                                        )
                            except Exception:
                                pass
                            return result
                        
                        pipe.__call__ = monitored_call
                    
                    return pipe
                
                transformers.pipeline = monitored_pipeline
        except Exception as e:
            logger.warning(f"Could not patch transformers: {e}")
    
    def _patch_openai(self):
        """Monkey-patch OpenAI client (v1.0+ API)."""
        try:
            import openai
            if hasattr(openai, 'OpenAI'):
                original_completion = openai.OpenAI.chat.completions.create

                @wraps(original_completion)
                def monitored_completion(self_client, *args, **kwargs):
                    messages = kwargs.get('messages', [])
                    prompt = str(messages) if messages else str(args[1] if len(args) > 1 else '')

                    start = time.time()
                    response = original_completion(self_client, *args, **kwargs)
                    latency_ms = (time.time() - start) * 1000

                    try:
                        completion = response.choices[0].message.content
                        prompt_tokens = response.usage.prompt_tokens
                        completion_tokens = response.usage.completion_tokens
                        model = kwargs.get('model', 'gpt-unknown')

                        self.mirror.log_reflexive_prompt(
                            prompt=prompt,
                            response=completion,
                            provider="openai",
                            model=model,
                            prompt_tokens=prompt_tokens,
                            completion_tokens=completion_tokens,
                            latency_ms=latency_ms,
                            pii_scrub=True
                        )
                    except Exception:
                        pass

                    return response

                openai.OpenAI.chat.completions.create = monitored_completion
        except Exception as e:
            logger.warning(f"Could not patch openai: {e}")
    
    def _patch_anthropic(self):
        """Monkey-patch Anthropic client."""
        try:
            import anthropic
            if hasattr(anthropic, 'Anthropic'):
                logger.info("Anthropic patching not yet implemented — contributions welcome")
        except ImportError:
            pass
        except Exception as e:
            logger.warning(f"Could not patch anthropic: {e}")
    
    def _patch_langchain(self):
        """Monkey-patch LangChain."""
        try:
            # LangChain has many components - just try the main invoke
            from langchain.chains import LLMChain
            original_invocation = LLMChain.invoke
            
            def monitored_invoke(self, inputs, **kwargs):
                result = original_invocation(self, inputs, **kwargs)
                try:
                    # Try to extract useful info
                    if hasattr(result, 'get'):
                        text = result.get('text', '') or result.get('output', '')
                        prompt = inputs.get('prompt', '') or inputs.get('text', '')
                        
                        self.mirror.log_reflexive_prompt(
                            prompt=str(prompt),
                            response=str(text),
                            provider="langchain",
                            pii_scrub=True
                        )
                except Exception:
                    pass
                return result
            
            LLMChain.invoke = monitored_invoke
        except Exception as e:
            logger.warning(f"Could not patch langchain: {e}")


def init(
    api_url: str = "http://localhost:8000",
    model_id: str = "default",
    api_key: Optional[str] = None,
    auto_patch: bool = True,
    patch_blacklist: Optional[List[str]] = None,
    pii_scrubbing: bool = True,
    otel_enabled: bool = False,
    otel_endpoint: Optional[str] = None,
    **kwargs
) -> 'DarpanMirror':
    """
    Initialize Darpan with zero configuration.
    
    This is the main entry point for the SDK. Just call this function
    and all supported ML libraries will be automatically instrumented.
    
    Args:
        api_url: Base URL of Darpan API
        model_id: Unique identifier for this model
        api_key: Optional API key
        auto_patch: If True, automatically hook into sklearn, PyTorch, OpenAI, etc.
        patch_blacklist: List of libraries to skip patching
        pii_scrubbing: Enable PII scrubbing (default: True for SOC2 compliance)
        **kwargs: Additional options passed to DarpanMirror
    
    Returns:
        DarpanMirror instance
    
    Example:
        >>> import darpan
        >>> darpan.init(api_url="http://localhost:8000", model_id="churn-model")
        >>> 
        >>> # That's it! All model calls are now monitored
        >>> from sklearn.linear_model import LogisticRegression
        >>> model = LogisticRegression()
        >>> model.fit(X_train, y_train)
        >>> predictions = model.predict(X_test)  # Auto-logged!
    """
    global _darpan_mirror
    
    # Import DarpanMirror here to avoid circular imports
    from darpan_sdk.client import DarpanMirror
    
    # Create mirror instance with PII scrubbing enabled by default
    _darpan_mirror = DarpanMirror(
        api_url=api_url,
        model_id=model_id,
        api_key=api_key,
        pii_scrubbing=pii_scrubbing,
        otel_enabled=otel_enabled,
        otel_endpoint=otel_endpoint,
        **kwargs
    )
    
    # Auto-patch supported libraries if enabled
    if auto_patch:
        patcher = AutoPatcher(_darpan_mirror, patch_blacklist)
        results = patcher.patch_all()
        
        # Log what was patched
        patched_libs = [k for k, v in results.items() if v]
        if patched_libs:
            logger.info(f"Darpan auto-patched: {', '.join(patched_libs)}")
    
    return _darpan_mirror


# Import wraps for decorator
from functools import wraps

# Also expose darpan as a convenience
class Darpan:
    """Convenience class for darpan.init()"""
    
    @staticmethod
    def init(**kwargs):
        return init(**kwargs)


# Make this importable as 'import darpan; darpan.init()'
__all__ = ['init', 'AutoPatcher', 'get_mirror', 'Darpan']