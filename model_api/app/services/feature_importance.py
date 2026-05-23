"""
Feature importance analysis for drift.
"""

import logging
from typing import List, Dict, Any, Optional
from collections import defaultdict
import numpy as np

logger = logging.getLogger(__name__)


class FeatureImportance:
    """Analyze feature importance for drift."""
    
    def __init__(self):
        self.feature_importance = {}
        self.correlations = {}
    
    def calculate_from_reflections(
        self,
        reflections: List[Dict[str, Any]],
        actual_column: str = "actual"
    ) -> Dict[str, float]:
        """Calculate feature importance from reflection data."""
        if not reflections or len(reflections) < 10:
            return {}
        
        # Group by feature
        feature_values = defaultdict(list)
        actual_values = []
        
        for ref in reflections:
            features = ref.get("features", {})
            actual = ref.get("actual", {})
            
            for name, value in features.items():
                if isinstance(value, (int, float)):
                    feature_values[name].append(value)
            
            # Get actual (binary: correct/incorrect)
            if actual:
                actual_values.append(1 if actual.get("class") else 0)
        
        if not actual_values:
            return {}
        
        # Calculate importance using variance-based method
        importance = {}
        
        for name, values in feature_values.items():
            if len(values) < 10:
                continue
            
            arr = np.array(values)
            
            # Feature variance (higher = more discriminative)
            variance = np.var(arr)
            
            # Correlation with correctness
            if len(values) == len(actual_values):
                correlation = np.corrcoef(values, actual_values[:len(values)])[0, 1]
                if not np.isnan(correlation):
                    importance[name] = abs(correlation) * variance
                else:
                    importance[name] = variance
            else:
                importance[name] = variance
        
        # Normalize
        total = sum(importance.values()) if importance else 1
        self.feature_importance = {k: v / total for k, v in importance.items()}
        
        return self.feature_importance
    
    def detect_important_feature_drift(
        self,
        current_features: Dict[str, float],
        baseline_features: Dict[str, float]
    ) -> List[Dict[str, Any]]:
        """Detect drift in important features."""
        if not self.feature_importance:
            return []
        
        drifts = []
        
        for name, current_value in current_features.items():
            if name not in baseline_features:
                continue
            
            baseline_value = baseline_features[name]
            importance = self.feature_importance.get(name, 0)
            
            # Calculate relative change
            if baseline_value != 0:
                relative_change = abs(current_value - baseline_value) / abs(baseline_value)
            else:
                relative_change = abs(current_value - baseline_value)
            
            # Only flag if feature is important and has significant drift
            if importance > 0.1 and relative_change > 0.2:
                drifts.append({
                    "feature": name,
                    "importance": importance,
                    "current_value": current_value,
                    "baseline_value": baseline_value,
                    "relative_change": relative_change,
                    "severity": "high" if relative_change > 0.5 else "medium"
                })
        
        # Sort by importance
        drifts.sort(key=lambda x: x["importance"], reverse=True)
        
        return drifts
    
    def get_top_features(self, n: int = 10) -> List[tuple]:
        """Get top N important features."""
        if not self.feature_importance:
            return []
        
        sorted_features = sorted(
            self.feature_importance.items(),
            key=lambda x: x[1],
            reverse=True
        )
        
        return sorted_features[:n]


def analyze_feature_drift(
    current_reflections: List[Dict],
    baseline_reflections: List[Dict],
    n_top: int = 5
) -> Dict[str, Any]:
    """Analyze feature-level drift."""
    analyzer = FeatureImportance()
    
    # Calculate importance from baseline
    analyzer.calculate_from_reflections(baseline_reflections)
    
    # Get top features
    top_features = analyzer.get_top_features(n_top)
    
    # Calculate current stats
    current_stats = {}
    for name, _ in top_features:
        values = [r.get("features", {}).get(name, 0) for r in current_reflections if isinstance(r.get("features", {}).get(name), (int, float))]
        if values:
            current_stats[name] = {
                "mean": np.mean(values),
                "std": np.std(values),
                "min": np.min(values),
                "max": np.max(values)
            }
    
    # Calculate baseline stats
    baseline_stats = {}
    for name, _ in top_features:
        values = [r.get("features", {}).get(name, 0) for r in baseline_reflections if isinstance(r.get("features", {}).get(name), (int, float))]
        if values:
            baseline_stats[name] = {
                "mean": np.mean(values),
                "std": np.std(values)
            }
    
    # Find significant drifts
    significant_drifts = []
    for name in current_stats:
        if name in baseline_stats:
            current_mean = current_stats[name]["mean"]
            baseline_mean = baseline_stats[name]["mean"]
            baseline_std = baseline_stats[name]["std"]
            
            if baseline_std > 0:
                zscore = abs(current_mean - baseline_mean) / baseline_std
                if zscore > 2:
                    significant_drifts.append({
                        "feature": name,
                        "zscore": zscore,
                        "current_mean": current_mean,
                        "baseline_mean": baseline_mean,
                        "importance": analyzer.feature_importance.get(name, 0)
                    })
    
    significant_drifts.sort(key=lambda x: x["zscore"], reverse=True)
    
    return {
        "top_features": [{"feature": f, "importance": round(i, 4)} for f, i in top_features],
        "significant_drifts": significant_drifts[:n_top],
        "total_features_analyzed": len(analyzer.feature_importance)
    }