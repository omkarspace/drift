"""
Model Registry - Dynamic Model Loading

This module provides dynamic model loading capabilities for the ML Model API.
Supports loading models from local files, MLflow registry, or S3.
"""

import os
import logging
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
    HUGGING_FACE = "huggingface"


class ModelRegistry:
    """
    Model Registry for managing multiple ML models.

    Supports:
    - Local file system models
    - MLflow model registry
    - S3 model storage
    - Database-backed model storage
    - Hugging Face model hub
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
        source: ModelSource = ModelSource.LOCAL,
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
            "status": "registered",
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
        source = model_info.get("source", ModelSource.LOCAL.value)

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
            elif framework == "huggingface":
                # Hugging Face model loading
                from huggingface_hub import hf_hub_download, login
                import torch
                import os

                # Get HF token from environment if available
                hf_token = os.environ.get("HF_TOKEN")
                if hf_token:
                    login(token=hf_token, add_to_git_credential=False)

                # Determine if we're loading from HF Hub or local cache
                if source == ModelSource.HUGGING_FACE.value:
                    # Loading directly from Hugging Face Hub
                    repo_id = model_path

                    # Try to determine model type from metadata or fallback to AutoModel
                    model_type = model_info.get("model_type", "").lower()

                    try:
                        if "classification" in model_type:
                            from transformers import AutoModelForSequenceClassification

                            model = AutoModelForSequenceClassification.from_pretrained(
                                repo_id
                            )
                        elif "text" in model_type or "nlp" in model_type:
                            from transformers import AutoModel

                            model = AutoModel.from_pretrained(repo_id)
                        elif "image" in model_type or "vision" in model_type:
                            from transformers import AutoModelForImageClassification

                            model = AutoModelForImageClassification.from_pretrained(
                                repo_id
                            )
                        else:
                            # Default to AutoModel for feature extraction
                            from transformers import AutoModel

                            model = AutoModel.from_pretrained(repo_id)
                    except Exception as e:
                        logger.warning(
                            f"Failed to load model with AutoModel classes: {str(e)}"
                        )
                        # Fallback to trying to load as a PyTorch model file
                        try:
                            model_path = hf_hub_download(
                                repo_id=repo_id, filename="pytorch_model.bin"
                            )
                            model = torch.load(
                                model_path, map_location="cpu", weights_only=True
                            )
                        except Exception as e:
                            logger.warning(
                                "Failed to load pytorch_model.bin: %s. Trying joblib fallback.",
                                e,
                            )
                            # Last fallback - try to load with joblib (for sklearn models on HF)
                            model_path = hf_hub_download(
                                repo_id=repo_id, filename="model.joblib"
                            )
                            model = joblib.load(model_path)
                else:
                    # Local HF cached model or local file
                    model = joblib.load(model_path)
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
        self, model_id: str, features: np.ndarray, return_proba: bool = False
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
            "prediction": (
                int(prediction[0])
                if hasattr(prediction, "__iter__")
                else int(prediction)
            ),
            "model_id": model_id,
            "model_name": model_info["name"],
            "model_version": model_info["version"],
            "latency_ms": round(latency_ms, 2),
        }

        if return_proba:
            try:
                proba = model.predict_proba(features)
                result["probability"] = (
                    proba[0].tolist() if hasattr(proba[0], "tolist") else list(proba[0])
                )
            except Exception as e:
                logger.warning(
                    "predict_proba not available for model %s: %s", model_id, e
                )

        return result

    def add_model_version(
        self,
        parent_model_id: str,
        new_version: str,
        new_model_path: str,
        metrics: Optional[Dict] = None,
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
            metadata={"parent_model": parent_model_id, "metrics": metrics},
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
            models.append(
                {
                    "name": filepath.stem,
                    "size_bytes": stat.st_size,
                    "modified_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                }
            )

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
                    "features": [
                        "sepal_length",
                        "sepal_width",
                        "petal_length",
                        "petal_width",
                    ],
                },
            )

    return _model_registry
