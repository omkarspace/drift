import logging
import numpy as np
from typing import Dict, Any

logger = logging.getLogger(__name__)


class XAIEngine:
    """
    Explainable AI (XAI) Engine for Darpan.
    Provides feature attribution scores to explain model predictions.
    """

    def __init__(self):
        self.feature_names = [
            "sepal_length",
            "sepal_width",
            "petal_length",
            "petal_width",
        ]

    def explain_prediction(
        self, model: Any, features: np.ndarray, prediction: int
    ) -> Dict[str, float]:
        """
        Explain a specific prediction using feature attribution.

        Algorithm:
        - If Linear/Logistic Regression: Use normalized coefficients.
        - If Tree-based: Use internal feature importance (global) or perturbation (local).
        - Default: Use Perturbation-based attribution (LIME-lite).
        """
        try:
            # 1. Try to use model coefficients if it's a linear model
            if hasattr(model, "coef_"):
                return self._explain_linear(model, features, prediction)

            # 2. Try to use feature_importances_ (Global backup)
            if hasattr(model, "feature_importances_"):
                importances = model.feature_importances_
                return {
                    name: float(imp)
                    for name, imp in zip(self.feature_names, importances)
                }

            # 3. Fallback: Perturbation-based Local Explanation
            return self._explain_perturbation(model, features, prediction)

        except Exception as e:
            logger.error(f"XAI calculation failed: {e}")
            return {name: 0.0 for name in self.feature_names}

    def _explain_linear(self, model, features, prediction) -> Dict[str, float]:
        """Explain via normalized linear coefficients."""
        # For multi-class, coef_ is (n_classes, n_features)
        coef = model.coef_
        if coef.ndim > 1:
            # Get coefficients for the predicted class
            class_coef = coef[prediction]
        else:
            class_coef = coef

        # Attribution = features * coefficients
        attribution = features.flatten() * class_coef

        # Normalize to 0-1 range for the UI
        abs_attr = np.abs(attribution)
        total = np.sum(abs_attr)
        if total > 0:
            norm_attr = abs_attr / total
        else:
            norm_attr = abs_attr

        return {
            name: float(score) for name, score in zip(self.feature_names, norm_attr)
        }

    def _explain_perturbation(self, model, features, prediction) -> Dict[str, float]:
        """Perturb features to see how prediction probability changes."""
        base_features = features.copy()
        try:
            base_proba = model.predict_proba(base_features)[0][prediction]
        except Exception:
            # If no predict_proba, use decision_function or just skip
            return {name: 0.25 for name in self.feature_names}

        attributions = []
        for i in range(len(self.feature_names)):
            perturbed = base_features.copy()
            # Perturb by 10%
            delta = perturbed[0, i] * 0.1 if perturbed[0, i] != 0 else 0.1
            perturbed[0, i] += delta

            new_proba = model.predict_proba(perturbed)[0][prediction]
            # Impact is the absolute change in probability
            impact = abs(new_proba - base_proba)
            attributions.append(impact)

        total = sum(attributions)
        if total > 0:
            return {
                name: float(a / total)
                for name, a in zip(self.feature_names, attributions)
            }
        return {name: 0.25 for name in self.feature_names}


xai_engine = XAIEngine()
