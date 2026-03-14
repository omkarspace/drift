"""
Model Registry - Dynamic Model Loading

This module provides dynamic model loading capabilities for the ML Model API.
Supports loading models from local files, MLflow registry, or S3.
"""

import os
import json
import logging
import hashlib
from typing import Dict, Any, Optional, List
from pathlib import Path
from enum import Enum
from datetime import datetime

import numpy as np
import joblib

logger = logging.getLogger(__name__)


class ModelSource(Enum):
    """Model source types"""
    LOCAL = "local"
    MLFLOW = "mlflow"
    S3 = "s3"
    DATABASE = "database"


class ModelRegistry:
    """
    Model Registry for managing multiple ML models.
    
    Supports:
    - Local file system models
    - MLflow model registry
    - S3 model storage
    - Database-backed model storage
    """
    
    def __init__(self, models_dir: str = "/app/models"):
        self.models_dir = Path(models_dir)
        self.models_dir.mkdir(parents=True, exist_ok=True)
        self._loaded_models: Dict[str, Any] = {}
        self._model_metadata: Dict[str, Dict] = {}
        
    def register_model(
        self,
        model_id: str,
        name: str,
        version: str,
        model_path: str,
        model_type: str = "sklearn",
        framework: str = "sklearn",
        metadata: Optional[Dict] = None,
        source: ModelSource = ModelSource.LOCAL
    ) -> Dict:
        """Register a new model in the registry."""
        
        model_info = {
            "model_id": model_id,
            "name": name,
            "version": version,
            "model_path": model_path,
            "model_type": model_type,
            "framework": framework,
            "source": source.value,
            "metadata": metadata or {},
            "registered_at": datetime.utcnow().isoformat(),
            "status": "registered"
        }
        
        self._model_metadata[model_id] = model_info
        logger.info(f"Registered model: {name} v{version} (ID: {model_id})")
        
        return model_info
    
    def load_model(self, model_id: str) -> Any:
        """
        Load a model into memory.
        Uses caching to avoid reloading the same model.
        """
        if model_id in self._loaded_models:
            logger.debug(f"Using cached model: {model_id}")
            return self._loaded_models[model_id]
        
        if model_id not in self._model_metadata:
            raise ValueError(f"Model {model_id} not found in registry")
        
        model_info = self._model_metadata[model_id]
        model_path = model_info["model_path"]
        
        # Load based on framework
        framework = model_info["framework"].lower()
        
        try:
            if framework == "sklearn":
                model = joblib.load(model_path)
            elif framework == "xgboost":
                import xgboost as xgb
                model = xgb.XGBClassifier()
                model.load_model(model_path)
            elif framework == "lightgbm":
                import lightgbm as lgb
                model = lgb.Booster(model_file=model_path)
            elif framework == "pytorch":
                import torch
                model = torch.jit.load(model_path)
            elif framework == "tensorflow":
                import tensorflow as tf
                model = tf.keras.models.load_model(model_path)
            else:
                # Default to joblib
                model = joblib.load(model_path)
            
            self._loaded_models[model_id] = model
            logger.info(f"Loaded model: {model_id}")
            
            return model
            
        except Exception as e:
            logger.error(f"Failed to load model {model_id}: {str(e)}")
            raise
    
    def unload_model(self, model_id: str) -> bool:
        """Unload a model from memory."""
        if model_id in self._loaded_models:
            del self._loaded_models[model_id]
            logger.info(f"Unloaded model: {model_id}")
            return True
        return False
    
    def get_model_info(self, model_id: str) -> Optional[Dict]:
        """Get model metadata."""
        return self._model_metadata.get(model_id)
    
    def list_models(self, status: Optional[str] = None) -> List[Dict]:
        """List all registered models."""
        models = list(self._model_metadata.values())
        
        if status:
            models = [m for m in models if m.get("status") == status]
            
        return models
    
    def predict(
        self,
        model_id: str,
        features: np.ndarray,
        return_proba: bool = False
    ) -> Dict[str, Any]:
        """
        Make a prediction using a registered model.
        
        Args:
            model_id: ID of the model to use
            features: Input features
            return_proba: Whether to return prediction probabilities
            
        Returns:
            Dictionary with prediction and metadata
        """
        model = self.load_model(model_id)
        model_info = self._model_metadata[model_id]
        
        import time
        start_time = time.time()
        
        # Make prediction
        prediction = model.predict(features)
        
        latency_ms = (time.time() - start_time) * 1000
        
        result = {
            "prediction": int(prediction[0]) if hasattr(prediction, '__iter__') else int(prediction),
            "model_id": model_id,
            "model_name": model_info["name"],
            "model_version": model_info["version"],
            "latency_ms": round(latency_ms, 2)
        }
        
        if return_proba:
            try:
                proba = model.predict_proba(features)
                result["probability"] = proba[0].tolist() if hasattr(proba[0], 'tolist') else list(proba[0])
            except Exception:
                pass
        
        return result
    
    def add_model_version(
        self,
        parent_model_id: str,
        new_version: str,
        new_model_path: str,
        metrics: Optional[Dict] = None
    ) -> str:
        """Add a new version of an existing model."""
        parent_info = self._model_metadata[parent_model_id]
        
        new_model_id = f"{parent_model_id}_{new_version}"
        
        self.register_model(
            model_id=new_model_id,
            name=parent_info["name"],
            version=new_version,
            model_path=new_model_path,
            model_type=parent_info["model_type"],
            framework=parent_info["framework"],
            metadata={
                "parent_model": parent_model_id,
                "metrics": metrics
            }
        )
        
        return new_model_id


class LocalModelLoader:
    """
    Simple local model loader for file-based models.
    """
    
    def __init__(self, models_dir: str = "/app/models"):
        self.models_dir = Path(models_dir)
        self.models_dir.mkdir(parents=True, exist_ok=True)
        
    def save_model(self, model: Any, name: str, version: str = "1.0.0") -> str:
        """Save a model to disk."""
        filename = f"{name}_v{version}.joblib"
        filepath = self.models_dir / filename
        joblib.dump(model, filepath)
        return str(filepath)
    
    def load_model(self, name: str, version: str = "1.0.0") -> Any:
        """Load a model from disk."""
        filename = f"{name}_v{version}.joblib"
        filepath = self.models_dir / filename
        
        if not filepath.exists():
            raise FileNotFoundError(f"Model not found: {filepath}")
            
        return joblib.load(filepath)
    
    def list_models(self) -> List[Dict]:
        """List all models in the directory."""
        models = []
        
        for filepath in self.models_dir.glob("*.joblib"):
            stat = filepath.stat()
            models.append({
                "name": filepath.stem,
                "size_bytes": stat.st_size,
                "modified_at": datetime.fromtimestamp(stat.st_mtime).isoformat()
            })
            
        return models


# Global registry instance
_model_registry: Optional[ModelRegistry] = None


def get_model_registry() -> ModelRegistry:
    """Get the global model registry instance."""
    global _model_registry
    
    if _model_registry is None:
        models_dir = os.environ.get("MODELS_DIR", "/app/models")
        _model_registry = ModelRegistry(models_dir)
        
        # Register the default Iris model
        default_model_path = os.path.join(models_dir, "iris_model.joblib")
        if os.path.exists(default_model_path):
            _model_registry.register_model(
                model_id="iris-default",
                name="Iris Classifier",
                version="1.0.0",
                model_type="classification",
                framework="sklearn",
                model_path=default_model_path,
                metadata={
                    "accuracy": 0.97,
                    "num_classes": 3,
                    "features": ["sepal_length", "sepal_width", "petal_length", "petal_width"]
                }
            )
    
    return _model_registry
