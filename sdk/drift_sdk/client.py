"""
DriftClient - Main client for logging predictions to Drift platform.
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
    from drift_sdk.integrations import sklearn, xgboost, pytorch, huggingface
    INTEGRATIONS_AVAILABLE = True
except ImportError:
    INTEGRATIONS_AVAILABLE = False


class PredictionBatch:
    """Buffer for batching predictions before sending to server."""

    def __init__(self, max_size: int = 50, flush_interval: float = 5.0):
        self.max_size = max_size
        self.flush_interval = flush_interval
        self.predictions: List[Dict[str, Any]] = []
        self._lock = threading.Lock()
        self._last_flush = datetime.now()

    def add(self, prediction: Dict[str, Any]) -> bool:
        """Add a prediction to batch. Returns True if batch should be flushed."""
        with self._lock:
            self.predictions.append(prediction)
            should_flush = (
                len(self.predictions) >= self.max_size or
                (datetime.now() - self._last_flush).total_seconds() >= self.flush_interval
            )
            return should_flush

    def get_and_clear(self) -> List[Dict[str, Any]]:
        """Get all predictions and clear the batch."""
        with self._lock:
            predictions = self.predictions.copy()
            self.predictions.clear()
            self._last_flush = datetime.now()
            return predictions

    def size(self) -> int:
        """Get current batch size."""
        with self._lock:
            return len(self.predictions)


class WrappedModel:
    """Proxy class that wraps a model and automatically logs predictions."""

    def __init__(self, model: Any, client: 'DriftClient', model_id: str):
        self._model = model
        self._client = client
        self._model_id = model_id

    def predict(self, X: Any, **kwargs) -> Any:
        """Predict and automatically log to Drift."""
        prediction = self._model.predict(X, **kwargs)
        
        if hasattr(X, 'iloc'):
            features = X.to_dict('records')[0] if len(X) > 0 else {}
        elif hasattr(X, 'tolist'):
            features = {'features': X.tolist()} if NUMPY_AVAILABLE and isinstance(X, np.ndarray) else {}
        else:
            features = {'input': str(X)}

        self._client.log_prediction(
            features=features,
            prediction=int(prediction[0]) if hasattr(prediction, '__getitem__') else int(prediction),
            model_id=self._model_id
        )
        
        return prediction

    def __call__(self, X: Any, **kwargs) -> Any:
        return self.predict(X, **kwargs)


class DriftClient:
    """
    Main client for Drift ML Monitoring Platform.
    
    Usage:
        client = DriftClient(api_url="http://localhost:8000", model_id="my-model")
        client.log_prediction(features={"x": 1.0, "y": 2.0}, prediction=1)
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
    ):
        """
        Initialize DriftClient.
        
        Args:
            api_url: Base URL of Drift API (e.g., "http://localhost:8000")
            model_id: Unique identifier for this model in Drift
            api_key: Optional API key for authentication
            async_mode: If True, uses background thread for non-blocking logging
            batch_size: Number of predictions to batch before sending
            flush_interval: Seconds to wait before flushing batch
            fallback_dir: Directory for local CSV fallback if API unreachable
        """
        self.api_url = api_url.rstrip('/')
        self.model_id = model_id
        self.api_key = api_key
        self.async_mode = async_mode
        self.fallback_dir = fallback_dir or os.path.expanduser("~/.drift")
        
        self._batch = PredictionBatch(max_size=batch_size, flush_interval=flush_interval)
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
                
                prediction, flush_batch = item
                
                if flush_batch:
                    self._flush_batch()
                
                self._send_prediction(prediction)
                
            except queue.Empty:
                if self._batch.size() > 0:
                    self._flush_batch()
            except Exception as e:
                logger.error(f"Error in worker: {e}")

    def _flush_batch(self):
        """Send all buffered predictions to the server."""
        predictions = self._batch.get_and_clear()
        if not predictions:
            return
        
        try:
            response = requests.post(
                f"{self.api_url}/predict/log/batch",
                json={"predictions": predictions},
                headers=self._get_headers(),
                timeout=10,
            )
            response.raise_for_status()
        except requests.RequestException as e:
            logger.warning(f"Failed to send batch: {e}, saving to fallback")
            self._save_to_fallback(predictions)

    def _send_prediction(self, prediction: Dict[str, Any]):
        """Send a single prediction to the server."""
        try:
            response = requests.post(
                f"{self.api_url}/predict/log",
                json=prediction,
                headers=self._get_headers(),
                timeout=5,
            )
            response.raise_for_status()
            return response.json().get('prediction_id')
        except requests.RequestException as e:
            logger.warning(f"Failed to send prediction: {e}, saving to fallback")
            self._save_to_fallback([prediction])
            return None

    def _save_to_fallback(self, predictions: List[Dict[str, Any]]):
        """Save predictions to local CSV fallback."""
        fallback_file = os.path.join(self.fallback_dir, f"{self.model_id}_predictions.csv")
        
        import csv
        
        write_header = not os.path.exists(fallback_file)
        
        with open(fallback_file, 'a', newline='') as f:
            fieldnames = ['prediction_id', 'model_id', 'features', 'prediction', 'confidence', 'actual', 'metadata', 'client_timestamp']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            
            if write_header:
                writer.writeheader()
            
            for pred in predictions:
                row = {
                    'prediction_id': pred.get('prediction_id', str(uuid.uuid4())),
                    'model_id': pred.get('model_id', self.model_id),
                    'features': json.dumps(pred.get('features', {})),
                    'prediction': json.dumps(pred.get('prediction')),
                    'confidence': pred.get('confidence', ''),
                    'actual': pred.get('actual', ''),
                    'metadata': json.dumps(pred.get('metadata', {})),
                    'client_timestamp': pred.get('client_timestamp', datetime.utcnow().isoformat()),
                }
                writer.writerow(row)

    def _get_headers(self) -> Dict[str, str]:
        """Get HTTP headers for requests."""
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        return headers

    def log_prediction(
        self,
        features: Union[Dict, List, np.ndarray, 'pd.DataFrame'],
        prediction: Any,
        confidence: Optional[float] = None,
        actual: Optional[Any] = None,
        metadata: Optional[Dict] = None,
        model_id: Optional[str] = None,
    ) -> str:
        """
        Log a prediction to Drift.
        
        Args:
            features: Input features (dict, list, numpy array, or pandas DataFrame)
            prediction: The predicted value
            confidence: Optional confidence score
            actual: Optional ground truth (if known at log time)
            metadata: Optional additional context
            model_id: Optional override for default model_id
        
        Returns:
            prediction_id: UUID for this prediction
        """
        prediction_id = str(uuid.uuid4())
        
        from drift_sdk.utils import serialize_features
        serialized_features = serialize_features(features)
        
        pred_data = {
            "prediction_id": prediction_id,
            "model_id": model_id or self.model_id,
            "features": serialized_features,
            "prediction": prediction,
            "confidence": confidence,
            "actual": actual,
            "metadata": metadata or {},
            "client_timestamp": datetime.utcnow().isoformat(),
        }
        
        if self.async_mode:
            should_flush = self._batch.add(pred_data)
            self._request_queue.put((pred_data, should_flush))
        else:
            self._send_prediction(pred_data)
        
        return prediction_id

    def wrap(self, model: Any) -> WrappedModel:
        """
        Wrap a model to automatically log predictions on each call.
        
        Args:
            model: A sklearn, XGBoost, LightGBM, PyTorch, or HuggingFace model
        
        Returns:
            WrappedModel: A proxy object that logs predictions on predict()
        """
        if not INTEGRATIONS_AVAILABLE:
            raise ImportError("Integrations not available. Install with: pip install drift-sdk[integrations]")
        
        return WrappedModel(model, self, self.model_id)

    def set_reference_data(
        self,
        data: Union['pd.DataFrame', List[Dict], str],
        target_column: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Set reference data for a model (for drift detection).
        
        Args:
            data: Reference data (DataFrame, list of dicts, or CSV path)
            target_column: Optional name of target column
        
        Returns:
            Response from server
        """
        from drift_sdk.utils import serialize_features
        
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
                f"{self.api_url}/model/{self.model_id}/reference",
                json=payload,
                headers=self._get_headers(),
                timeout=30,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"Failed to set reference data: {e}")
            raise

    def log_llm(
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
    ) -> Dict[str, Any]:
        """
        Log an LLM inference event.
        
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
        
        Returns:
            Response from server
        """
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
                f"{self.api_url}/llm/log",
                json=payload,
                headers=self._get_headers(),
                timeout=10,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"Failed to log LLM event: {e}")
            raise

    def close(self):
        """Stop the background worker and flush pending predictions."""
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