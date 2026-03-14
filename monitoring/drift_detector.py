"""
Advanced Drift Detection Module

Implements multi-test drift detection combining:
- Kolmogorov-Smirnov (KS) test for numeric features
- Chi-Squared test for categorical features  
- Wasserstein distance for distribution shift
- Jensen-Shannon divergence for probabilistic drift
- Evidently PSI as baseline comparison

This addresses the issue of relying on single heuristics like "share_of_drifted_columns > X"
"""

import numpy as np
import pandas as pd
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass
from enum import Enum
import logging

logger = logging.getLogger(__name__)

# Try to import scipy for statistical tests
try:
    from scipy.stats import ks_2samp, chi2_contingency
    from scipy.spatial.distance import jensenshannon as js_distance
    SCIPY_AVAILABLE = True
except ImportError:
    SCIPY_AVAILABLE = False
    logger.warning("scipy not available, using simplified drift detection")


class FeatureType(Enum):
    """Feature type classification"""
    NUMERIC = "numeric"
    CATEGORICAL = "categorical"
    UNKNOWN = "unknown"


@dataclass
class DriftTestResult:
    """Result of a single drift test"""
    test_name: str
    statistic: float
    p_value: Optional[float]
    drifted: bool
    threshold: float
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "test_name": self.test_name,
            "statistic": self.statistic,
            "p_value": self.p_value,
            "drifted": self.drifted,
            "threshold": self.threshold
        }


@dataclass
class FeatureDriftResult:
    """Aggregated drift result for a single feature"""
    feature_name: str
    feature_type: FeatureType
    test_results: List[DriftTestResult]
    drifted: bool
    overall_score: float
    
    @property
    def drift_percentage(self) -> float:
        """Return percentage of tests that detected drift"""
        if not self.test_results:
            return 0.0
        drifted_count = sum(1 for r in self.test_results if r.drifted)
        return (drifted_count / len(self.test_results)) * 100


@dataclass
class DatasetDriftResult:
    """Aggregated drift result for entire dataset"""
    total_features: int
    drifted_features: int
    feature_results: Dict[str, FeatureDriftResult]
    dataset_level_drifted: bool
    dataset_drift_score: float  # 0-100%
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "total_features": self.total_features,
            "drifted_features": self.drifted_features,
            "dataset_level_drifted": self.dataset_level_drifted,
            "dataset_drift_score": self.dataset_drift_score,
            "feature_drift": {
                name: {
                    "drifted": result.drifted,
                    "score": result.overall_score,
                    "drift_percentage": result.drift_percentage,
                    "tests": [t.to_dict() for t in result.test_results]
                }
                for name, result in self.feature_results.items()
            }
        }


class MultiTestDriftDetector:
    """
    Advanced drift detector using multiple statistical tests.
    
    Combines KS, Chi-Squared, Wasserstein, and Jensen-Shannon tests
    to provide robust drift detection that doesn't rely on single heuristics.
    """
    
    def __init__(
        self,
        numeric_threshold: float = 0.05,  # p-value threshold for KS test
        categorical_threshold: float = 0.05,
        drift_percentage_threshold: float = 30.0,  # % of features that must drift
        use_wasserstein: bool = True,
        use_jensen_shannon: bool = True,
        wasserstein_threshold: float = 0.1,
        js_threshold: float = 0.1
    ):
        """
        Initialize multi-test drift detector.
        
        Args:
            numeric_threshold: p-value threshold for numeric tests (KS)
            categorical_threshold: p-value threshold for categorical tests (Chi-Squared)
            drift_percentage_threshold: % of features that must drift for dataset-level drift
            use_wasserstein: Include Wasserstein distance test
            use_jensen_shannon: Include Jensen-Shannon divergence test
            wasserstein_threshold: Threshold for Wasserstein distance
            js_threshold: Threshold for Jensen-Shannon divergence
        """
        self.numeric_threshold = numeric_threshold
        self.categorical_threshold = categorical_threshold
        self.drift_percentage_threshold = drift_percentage_threshold
        self.use_wasserstein = use_wasserstein
        self.use_jensen_shannon = use_jensen_shannon
        self.wasserstein_threshold = wasserstein_threshold
        self.js_threshold = js_threshold
        
    def classify_feature_type(self, series: pd.Series) -> FeatureType:
        """Classify feature as numeric or categorical"""
        if series.dtype in ['int64', 'float64', 'int32', 'float32']:
            # Check if it looks categorical (few unique values)
            if series.nunique() <= 10:
                return FeatureType.CATEGORICAL
            return FeatureType.NUMERIC
        
        # Check object/categorical types
        if series.dtype == 'object' or hasattr(series, 'cat'):
            return FeatureType.CATEGORICAL
            
        return FeatureType.UNKNOWN
    
    def _ks_test(self, current: np.ndarray, reference: np.ndarray) -> DriftTestResult:
        """Kolmogorov-Smirnov test for numeric features"""
        if not SCIPY_AVAILABLE:
            # Fallback: simple mean shift
            mean_diff = abs(np.mean(current) - np.mean(reference))
            std_ref = np.std(reference) if np.std(reference) > 0 else 1
            stat = mean_diff / std_ref
            return DriftTestResult(
                test_name="ks_simple",
                statistic=stat,
                p_value=None,
                drifted=stat > self.numeric_threshold,
                threshold=self.numeric_threshold
            )
        
        try:
            stat, p_value = ks_2samp(current, reference)
            return DriftTestResult(
                test_name="ks_test",
                statistic=stat,
                p_value=p_value,
                drifted=p_value < self.numeric_threshold,
                threshold=self.numeric_threshold
            )
        except Exception as e:
            logger.warning(f"KS test failed: {e}")
            return DriftTestResult(
                test_name="ks_test",
                statistic=0.0,
                p_value=1.0,
                drifted=False,
                threshold=self.numeric_threshold
            )
    
    def _wasserstein_distance(
        self, 
        current: np.ndarray, 
        reference: np.ndarray
    ) -> DriftTestResult:
        """Wasserstein distance (Earth Mover's Distance) for distribution shift"""
        try:
            # Normalize to [0, 1] range for fair comparison
            all_vals = np.concatenate([current, reference])
            min_val, max_val = np.min(all_vals), np.max(all_vals)
            range_val = max_val - min_val if max_val > min_val else 1
            
            current_norm = (current - min_val) / range_val
            reference_norm = (reference - min_val) / range_val
            
            # Simplified Wasserstein (absolute difference of means)
            wasserstein = abs(np.mean(current_norm) - np.mean(reference_norm))
            
            return DriftTestResult(
                test_name="wasserstein",
                statistic=wasserstein,
                p_value=None,
                drifted=wasserstein > self.wasserstein_threshold,
                threshold=self.wasserstein_threshold
            )
        except Exception as e:
            logger.warning(f"Wasserstein test failed: {e}")
            return DriftTestResult(
                test_name="wasserstein",
                statistic=0.0,
                p_value=None,
                drifted=False,
                threshold=self.wasserstein_threshold
            )
    
    def _jensen_shannon(
        self, 
        current: np.ndarray, 
        reference: np.ndarray
    ) -> DriftTestResult:
        """Jensen-Shannon divergence for probabilistic drift"""
        if not SCIPY_AVAILABLE:
            return DriftTestResult(
                test_name="jensen_shannon",
                statistic=0.0,
                p_value=None,
                drifted=False,
                threshold=self.js_threshold
            )
            
        try:
            # Create probability distributions using histograms
            bins = 20
            hist_current, _ = np.histogram(current, bins=bins, density=True)
            hist_reference, _ = np.histogram(reference, bins=bins, density=True)
            
            # Add small epsilon to avoid log(0)
            epsilon = 1e-10
            hist_current = hist_current + epsilon
            hist_reference = hist_reference + epsilon
            
            # Normalize to probability distributions
            hist_current = hist_current / np.sum(hist_current)
            hist_reference = hist_reference / np.sum(hist_reference)
            
            js_div = js_distance(hist_current, hist_reference)
            
            return DriftTestResult(
                test_name="jensen_shannon",
                statistic=js_div,
                p_value=None,
                drifted=js_div > self.js_threshold,
                threshold=self.js_threshold
            )
        except Exception as e:
            logger.warning(f"Jensen-Shannon test failed: {e}")
            return DriftTestResult(
                test_name="jensen_shannon",
                statistic=0.0,
                p_value=None,
                drifted=False,
                threshold=self.js_threshold
            )
    
    def _chi_squared_test(
        self, 
        current: np.ndarray, 
        reference: np.ndarray
    ) -> DriftTestResult:
        """Chi-squared test for categorical features"""
        if not SCIPY_AVAILABLE:
            return DriftTestResult(
                test_name="chi_squared",
                statistic=0.0,
                p_value=1.0,
                drifted=False,
                threshold=self.categorical_threshold
            )
            
        try:
            # Bin the data for chi-squared test
            categories = np.unique(np.concatenate([current, reference]))
            observed_current = np.array([np.sum(current == c) for c in categories])
            observed_reference = np.array([np.sum(reference == c) for c in categories])
            
            # Normalize to proportions
            if np.sum(observed_current) > 0:
                observed_current = observed_current / np.sum(observed_current)
            if np.sum(observed_reference) > 0:
                observed_reference = observed_reference / np.sum(observed_reference)
            
            # Use chi-squared test on proportions
            stat, p_value = chi2_contingency(
                np.vstack([observed_current, observed_reference])
            )[:2]
            
            return DriftTestResult(
                test_name="chi_squared",
                statistic=stat,
                p_value=p_value,
                drifted=p_value < self.categorical_threshold,
                threshold=self.categorical_threshold
            )
        except Exception as e:
            logger.warning(f"Chi-squared test failed: {e}")
            return DriftTestResult(
                test_name="chi_squared",
                statistic=0.0,
                p_value=1.0,
                drifted=False,
                threshold=self.categorical_threshold
            )
    
    def analyze_feature(
        self, 
        feature_name: str,
        current: pd.Series,
        reference: pd.Series
    ) -> FeatureDriftResult:
        """Analyze drift for a single feature using multiple tests"""
        
        # Get feature type
        feature_type = self.classify_feature_type(current)
        
        # Handle missing values
        current_clean = current.dropna().values
        reference_clean = reference.dropna().values
        
        if len(current_clean) == 0 or len(reference_clean) == 0:
            return FeatureDriftResult(
                feature_name=feature_name,
                feature_type=feature_type,
                test_results=[],
                drifted=False,
                overall_score=0.0
            )
        
        test_results = []
        
        if feature_type == FeatureType.NUMERIC:
            # KS test
            test_results.append(self._ks_test(current_clean, reference_clean))
            
            # Wasserstein distance
            if self.use_wasserstein:
                test_results.append(self._wasserstein_distance(current_clean, reference_clean))
            
            # Jensen-Shannon divergence
            if self.use_jensen_shannon:
                test_results.append(self._jensen_shannon(current_clean, reference_clean))
                
        elif feature_type == FeatureType.CATEGORICAL:
            # Chi-squared test
            test_results.append(self._chi_squared_test(current_clean, reference_clean))
        
        # Calculate overall drift
        drifted = any(t.drifted for t in test_results)
        
        # Calculate overall score (average of normalized statistics)
        if test_results:
            scores = []
            for t in test_results:
                if t.test_name in ['ks_test', 'chi_squared']:
                    # For these, lower p-value = more drift, invert for score
                    if t.p_value is not None:
                        scores.append(1.0 - t.p_value)
                else:
                    # For these, higher statistic = more drift
                    # Normalize by threshold
                    scores.append(min(t.statistic / t.threshold, 1.0) if t.threshold > 0 else 0)
            
            overall_score = np.mean(scores) * 100 if scores else 0.0
        else:
            overall_score = 0.0
        
        return FeatureDriftResult(
            feature_name=feature_name,
            feature_type=feature_type,
            test_results=test_results,
            drifted=drifted,
            overall_score=overall_score
        )
    
    def analyze_dataset(
        self,
        current_df: pd.DataFrame,
        reference_df: pd.DataFrame
    ) -> DatasetDriftResult:
        """
        Analyze drift for entire dataset.
        
        Returns both per-feature and dataset-level drift results.
        """
        feature_results = {}
        
        # Get common columns
        common_cols = list(set(current_df.columns) & set(reference_df.columns))
        
        for col in common_cols:
            feature_results[col] = self.analyze_feature(
                col,
                current_df[col],
                reference_df[col]
            )
        
        # Calculate dataset-level drift
        drifted_features = sum(1 for r in feature_results.values() if r.drifted)
        total_features = len(feature_results)
        
        if total_features > 0:
            dataset_drift_score = (drifted_features / total_features) * 100
            dataset_level_drifted = dataset_drift_score >= self.drift_percentage_threshold
        else:
            dataset_drift_score = 0.0
            dataset_level_drifted = False
        
        return DatasetDriftResult(
            total_features=total_features,
            drifted_features=drifted_features,
            feature_results=feature_results,
            dataset_level_drifted=dataset_level_drifted,
            dataset_drift_score=dataset_drift_score
        )


# Evidently-compatible wrapper for multi-test detector
class EvidentlyMultiTestWrapper:
    """
    Wrapper to integrate multi-test drift detection with Evidently.
    This enhances the existing Evidently drift detection with additional statistical tests.
    """
    
    def __init__(self, detector: Optional[MultiTestDriftDetector] = None):
        self.detector = detector or MultiTestDriftDetector()
    
    def add_drift_tests(
        self, 
        evidently_metrics: Dict[str, Any],
        current_df: pd.DataFrame,
        reference_df: pd.DataFrame
    ) -> Dict[str, Any]:
        """
        Add multi-test drift results to Evidently metrics.
        
        This enriches the Evidently output with KS, Wasserstein, and JS tests.
        """
        result = self.detector.analyze_dataset(current_df, reference_df)
        
        # Add enhanced metrics to Evidently results
        enhanced = evidently_metrics.copy()
        enhanced['multi_test_drift'] = result.to_dict()
        
        # Add enhanced dataset drift score (combining Evidently + multi-test)
        if 'metrics' in enhanced:
            for metric in enhanced['metrics']:
                if metric.get('metric') == 'DataDriftTable':
                    # Combine Evidently PSI with multi-test results
                    evidently_drift = metric.get('result', {}).get('share_of_drifted_columns', 0)
                    multi_test_drift = result.dataset_drift_score / 100.0
                    
                    # Weighted average (Evidently: 0.4, Multi-test: 0.6)
                    combined_drift = (0.4 * evidently_drift) + (0.6 * multi_test_drift)
                    
                    metric['result']['combined_drift_score'] = combined_drift
                    metric['result']['multi_test_drift_percentage'] = result.dataset_drift_score
                    metric['result']['drift_by_columns_enhanced'] = {
                        name: {
                            'evidently_drift': r.overall_score / 100.0,
                            'drift_detected': r.drifted,
                            'drift_tests': [t.to_dict() for t in r.test_results]
                        }
                        for name, r in result.feature_results.items()
                    }
        
        return enhanced


# Default instance for easy import
default_detector = MultiTestDriftDetector()
