"""
DarpanMirror - Main client for logging reflections to Darpan platform.

Supports:
- Reflection logging with batching
- LLM transmission monitoring
- PII scrubbing (enabled by default)
- Offline fallback to CSV
- Model wrapping for auto-instrumentation
"""

import os
import uuid
import json
import logging
import threading
import queue
from datetime import datetime
from typing import Any, Dict, List, Optional, Union
from functools import wraps

import requests

from darpan_sdk.pii import PIIScrubber
from darpan_sdk.telemetry import get_telemetry, configure_telemetry, SemanticConventions

logger = logging.getLogger(__name__)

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

try:
    from darpan_sdk.integrations import sklearn, xgboost, pytorch, huggingface
    INTEGRATIONS_AVAILABLE = True
except ImportError:
    INTEGRATIONS_AVAILABLE = False


class ReflectionBatch:
    """Buffer for batching reflections before sending to server."""

    def __init__(self, max_size: int = 50, flush_interval: float = 5.0):
        self.max_size = max_size
        self.flush_interval = flush_interval
        self.reflections: List[Dict[str, Any]] = []
        self._lock = threading.Lock()
        self._last_flush = datetime.now()

    def add(self, reflection: Dict[str, Any]) -> bool:
        """Add a reflection to batch. Returns True if batch should be flushed."""
        with self._lock:
            self.reflections.append(reflection)
            should_flush = (
                len(self.reflections) >= self.max_size or
                (datetime.now() - self._last_flush).total_seconds() >= self.flush_interval
            )
            return should_flush

    def get_and_clear(self) -> List[Dict[str, Any]]:
        """Get all reflections and clear the batch."""
        with self._lock:
            reflections = self.reflections.copy()
            self.reflections.clear()
            self._last_flush = datetime.now()
            return reflections

    def size(self) -> int:
        """Get current batch size."""
        with self._lock:
            return len(self.reflections)


class MirroredModel:
    """Proxy class that wraps a model and automatically logs reflections."""

    def __init__(self, model: Any, client: 'DarpanMirror', model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id

    def predict(self, X: Any, **kwargs) -> Any:
        """Predict and automatically log to Darpan."""
        prediction = self._model.predict(X, **kwargs)
        
        if hasattr(X, 'iloc'):
            features = X.to_dict('records')[0] if len(X) > 0 else {}
        elif hasattr(X, 'tolist'):
            features = {'features': X.tolist()} if NUMPY_AVAILABLE and isinstance(X, np.ndarray) else {}
        else:
            features = {'input': str(X)}

        self._client.log_reflection(
            features=features,
            prediction=int(prediction[0]) if hasattr(prediction, '__getitem__') else int(prediction),
            model_id=self._model_id
        )
        
        return prediction

    def __call__(self, X: Any, **kwargs) -> Any:
        return self.predict(X, **kwargs)


class DarpanMirror:
    """
    Main client for Darpan (Mirror) Monitoring Platform.
    
    Usage:
        client = DarpanMirror(api_url="http://localhost:8000", model_id="my-model")
        client.log_reflection(features={"x": 1.0, "y": 2.0}, prediction=1)
    """

    def __init__(
        self,
        api_url: str = "http://localhost:8000",
        model_id: str = "default",
        api_key: Optional[str] = None,
        async_mode: bool = True,
        batch_size: int = 50,
        flush_interval: float = 5.0,
        fallback_dir: Optional[str] = None,
        pii_scrubbing: bool = True,
        pii_custom_patterns: Optional[Dict[str, str]] = None,
        otel_enabled: bool = False,
        otel_endpoint: Optional[str] = None,
    ):
        """
        Initialize DarpanMirror.
        
        Args:
            api_url: Base URL of Darpan API (e.g., "http://localhost:8000")
            model_id: Unique identifier for this model in Darpan
            api_key: Optional API key for authentication
            async_mode: If True, uses background thread for non-blocking logging
            batch_size: Number of reflections to batch before sending
            flush_interval: Seconds to wait before flushing batch
            fallback_dir: Directory for local CSV fallback if API unreachable
            pii_scrubbing: If True, automatically scrub PII from features (SOC2/GDPR)
            pii_custom_patterns: Additional PII patterns to detect
            otel_enabled: If True, enable OpenTelemetry tracing
            otel_endpoint: OTel collector endpoint for telemetry export
        """
        self.api_url = api_url.rstrip('/')
        self.model_id = model_id
        self.api_key = api_key
        self.async_mode = async_mode
        self.fallback_dir = fallback_dir or os.path.expanduser("~/.darpan")
        
        # OpenTelemetry setup
        self.otel_enabled = otel_enabled
        if otel_enabled and otel_endpoint:
            configure_telemetry(
                service_name=f"darpan-{model_id}",
                otel_endpoint=otel_endpoint
            )
            self._telemetry = get_telemetry()
        else:
            self._telemetry = None
        
        # PII Scrubbing - enabled by default for compliance
        self.pii_scrubbing = pii_scrubbing
        self._pii_scrubber = PIIScrubber(
            custom_patterns=pii_custom_patterns,
            enabled=pii_scrubbing
        ) if pii_scrubbing else None
        
        self._batch = ReflectionBatch(max_size=batch_size, flush_interval=flush_interval)
        self._worker_thread: Optional[threading.Thread] = None
        self._request_queue: queue.Queue = queue.Queue()
        self._stop_event = threading.Event()
        
        os.makedirs(self.fallback_dir, exist_ok=True)
        
        if self.async_mode:
            self._start_worker()

    def _start_worker(self):
        """Start background worker thread for async logging."""
        self._worker_thread = threading.Thread(target=self._worker, daemon=True)
        self._worker_thread.start()

    def _worker(self):
        """Background worker that processes the request queue."""
        while not self._stop_event.is_set():
            try:
                item = self._request_queue.get(timeout=1)
                if item is None:
                    continue
                
                reflection, flush_batch = item
                
                if flush_batch:
                    self._flush_batch()
                
                self._send_reflection(reflection)
                
            except queue.Empty:
                if self._batch.size() > 0:
                    self._flush_batch()
            except Exception as e:
                logger.error(f"Error in reflection worker: {e}")

    def _flush_batch(self):
        """Send all buffered reflections to the server."""
        reflections = self._batch.get_and_clear()
        if not reflections:
            return
        
        try:
            response = requests.post(
                f"{self.api_url}/reflect/log/batch",
                json={"reflections": reflections},
                headers=self._get_headers(),
                timeout=10,
            )
            response.raise_for_status()
        except requests.RequestException as e:
            logger.warning(f"Failed to send reflection batch: {e}, saving to fallback")
            self._save_to_fallback(reflections)

    def _send_reflection(self, reflection: Dict[str, Any]):
        """Send a single reflection to the server."""
        try:
            response = requests.post(
                f"{self.api_url}/reflect/log",
                json=reflection,
                headers=self._get_headers(),
                timeout=5,
            )
            response.raise_for_status()
            return response.json().get('reflection_id')
        except requests.RequestException as e:
            logger.warning(f"Failed to send reflection: {e}, saving to fallback")
            self._save_to_fallback([reflection])
            return None

    def _save_to_fallback(self, reflections: List[Dict[str, Any]]):
        """Save reflections to local CSV fallback."""
        fallback_file = os.path.join(self.fallback_dir, f"{self.model_id}_reflections.csv")
        
        import csv
        
        write_header = not os.path.exists(fallback_file)
        
        with open(fallback_file, 'a', newline='') as f:
            fieldnames = ['reflection_id', 'model_id', 'features', 'prediction', 'confidence', 'actual', 'metadata', 'client_timestamp']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            
            if write_header:
                writer.writeheader()
            
            for ref in reflections:
                row = {
                    'reflection_id': ref.get('reflection_id', str(uuid.uuid4())),
                    'model_id': ref.get('model_id', self.model_id),
                    'features': json.dumps(ref.get('features', {})),
                    'prediction': json.dumps(ref.get('prediction')),
                    'confidence': ref.get('confidence', ''),
                    'actual': ref.get('actual', ''),
                    'metadata': json.dumps(ref.get('metadata', {})),
                    'client_timestamp': ref.get('client_timestamp', datetime.utcnow().isoformat()),
                }
                writer.writerow(row)

    def _get_headers(self) -> Dict[str, str]:
        """Get HTTP headers for requests."""
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        return headers

    def log_reflection(
        self,
        features: Union[Dict, List, np.ndarray, 'pd.DataFrame'],
        prediction: Any,
        confidence: Optional[float] = None,
        actual: Optional[Any] = None,
        metadata: Optional[Dict] = None,
        model_id: Optional[str] = None,
        pii_scrub: Optional[bool] = None,
    ) -> str:
        """
        Log a reflection to Darpan.
        
        Args:
            features: Input features (dict, list, numpy array, or pandas DataFrame)
            prediction: The predicted value
            confidence: Optional confidence score
            actual: Optional ground truth (if known at log time)
            metadata: Optional additional context
            model_id: Optional override for default model_id
            pii_scrub: Override PII scrubbing for this specific call
        
        Returns:
            reflection_id: UUID for this reflection
        """
        reflection_id = str(uuid.uuid4())
        
        from darpan_sdk.utils import serialize_features
        serialized_features = serialize_features(features)
        
        # PII Scrubbing - scrub features before sending to API
        # Raw PII never leaves local environment
        if self._pii_scrubber and serialized_features:
            should_scrub = pii_scrub if pii_scrub is not None else True
            if should_scrub and isinstance(serialized_features, dict):
                serialized_features = self._pii_scrubber.scrub_features(serialized_features)
        
        ref_data = {
            "reflection_id": reflection_id,
            "model_id": model_id or self.model_id,
            "features": serialized_features,
            "prediction": prediction,
            "confidence": confidence,
            "actual": actual,
            "metadata": metadata or {},
            "client_timestamp": datetime.utcnow().isoformat(),
        }
        
        # Record telemetry
        if self._telemetry:
            try:
                self._telemetry.record_reflection(
                    model_id=model_id or self.model_id,
                    latency_ms=0,  # Would need to track start time
                    success=True
                )
            except Exception:
                pass
        
        if self.async_mode:
            should_flush = self._batch.add(ref_data)
            self._request_queue.put((ref_data, should_flush))
        else:
            self._send_reflection(ref_data)
        
        return reflection_id

    def wrap(self, model: Any) -> MirroredModel:
        """
        Wrap a model to automatically log reflections on each call.
        
        Args:
            model: A sklearn, XGBoost, LightGBM, PyTorch, or HuggingFace model
        
        Returns:
            MirroredModel: A proxy object that logs reflections on predict()
        """
        if not INTEGRATIONS_AVAILABLE:
            raise ImportError("Integrations not available. Install with: pip install darpan-sdk[integrations]")

        try:
            import sklearn
            if isinstance(model, sklearn.base.BaseEstimator):
                from .integrations.sklearn import wrap_sklearn
                return wrap_sklearn(model, self, self.model_id)
        except ImportError:
            pass

        try:
            import xgboost as xgb
            if isinstance(model, xgb.Booster):
                from .integrations.xgboost import wrap_xgboost
                return wrap_xgboost(model, self, self.model_id)
        except ImportError:
            pass

        try:
            import torch
            if isinstance(model, torch.nn.Module):
                from .integrations.pytorch import wrap_pytorch
                return wrap_pytorch(model, self, self.model_id)
        except ImportError:
            pass

        try:
            import transformers
            if isinstance(model, transformers.Pipeline):
                from .integrations.huggingface import wrap_huggingface
                return wrap_huggingface(model, self, self.model_id)
        except ImportError:
            pass

        return MirroredModel(model, self, self.model_id)

    def set_mirror_baseline(
        self,
        data: Union['pd.DataFrame', List[Dict], str],
        target_column: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Set mirror baseline data for a model (for reflection/drift detection).
        
        Args:
            data: Baseline data (DataFrame, list of dicts, or CSV path)
            target_column: Optional name of target column
        
        Returns:
            Response from server
        """
        from darpan_sdk.utils import serialize_features
        
        if isinstance(data, str):
            if PANDAS_AVAILABLE:
                data = pd.read_csv(data)
            else:
                raise ImportError("pandas required for CSV loading")
        
        if PANDAS_AVAILABLE and isinstance(data, pd.DataFrame):
            features = serialize_features(data)
        else:
            features = data
        
        payload = {
            "model_id": self.model_id,
            "target_column": target_column,
            "data": features,
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/model/{self.model_id}/baseline",
                json=payload,
                headers=self._get_headers(),
                timeout=30,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"Failed to set mirror baseline: {e}")
            raise

    def log_reflexive_prompt(
        self,
        prompt: str,
        response: str,
        provider: str = "openai",
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
        latency_ms: float = 0,
        cost_usd: Optional[float] = None,
        session_id: Optional[str] = None,
        metadata: Optional[Dict] = None,
        user_feedback: Optional[str] = None,
        flagged: bool = False,
        pii_scrub: Optional[bool] = None,
    ) -> Dict[str, Any]:
        """
        Log an LLM reflexive prompt event.
        
        Args:
            prompt: User prompt
            response: LLM response
            provider: Provider name (openai, anthropic, mistral, custom)
            prompt_tokens: Number of prompt tokens
            completion_tokens: Number of completion tokens
            latency_ms: Response latency in milliseconds
            cost_usd: Cost in USD
            session_id: Session ID for multi-turn conversations
            metadata: Additional metadata
            user_feedback: User feedback (thumbs_up, thumbs_down)
            flagged: Whether user flagged this response
            pii_scrub: Override PII scrubbing for this specific call
        
        Returns:
            Response from server
        """
        # PII Scrubbing - scrub prompt/response before sending
        # Critical for LLM apps that may contain sensitive data
        if self._pii_scrubber:
            should_scrub = pii_scrub if pii_scrub is not None else True
            if should_scrub:
                prompt, response = self._pii_scrubber.scrub_llm_content(prompt, response)
        
        payload = {
            "model_id": self.model_id,
            "provider": provider,
            "prompt": prompt,
            "response": response,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "latency_ms": latency_ms,
            "cost_usd": cost_usd,
            "session_id": session_id,
            "metadata": metadata or {},
            "user_feedback": user_feedback,
            "flagged": flagged,
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/llm/reflect",
                json=payload,
                headers=self._get_headers(),
                timeout=10,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"Failed to log reflexive prompt: {e}")
            raise

    def close(self):
        """Stop the background worker and flush pending reflections."""
        self._stop_event.set()
        
        if self._batch.size() > 0:
            self._flush_batch()
        
        if self._worker_thread:
            self._request_queue.put(None)
            self._worker_thread.join(timeout=5)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()