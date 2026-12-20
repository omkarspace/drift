"""
Evidently monitoring configuration for drift detection.
"""

from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional
from enum import Enum


class DriftMethod(str, Enum):
    """Drift detection methods."""
    PSI = "psi"  # Population Stability Index
    KL_DIVERGENCE = "kl_divergence"
    KS_TEST = "ks_test"  # Kolmogorov-Smirnov
    LLM_JUDGE = "llm_judge"
    EWMA = "ewma"  # Exponentially Weighted Moving Average


class MetricType(str, Enum):
    """Types of metrics to monitor."""
    NUMERICAL = "numerical"
    CATEGORICAL = "categorical"
    TEXT = "text"
    PROBABILITY = "probability"


@dataclass
class ColumnConfig:
    """Configuration for a single column."""
    name: str
    column_type: MetricType
    drift_method: DriftMethod = DriftMethod.PSI
    
    # For numerical columns
    thresholds: Dict[str, float] = field(default_factory=lambda: {
        "info": 0.1,
        "warning": 0.2,
        "critical": 0.3
    })
    
    # For categorical
    categories: Optional[List[str]] = None
    
    # For text
    max_length: int = 1000
    
    # For probability
    probability_classes: Optional[List[str]] = None


@dataclass
class ModelMonitorConfig:
    """Configuration for model monitoring."""
    model_id: str
    model_type: str  # classification, regression, ranking
    
    # Reference data (baseline)
    reference_path: Optional[str] = None
    reference_size: int = 1000
    
    # Columns to monitor
    columns: List[ColumnConfig] = field(default_factory=list)
    
    # Prediction columns
    prediction_column: str = "prediction"
    actual_column: Optional[str] = "actual"
    probability_columns: Optional[List[str]] = None
    
    # Monitoring settings
    check_frequency: str = "hourly"  # hourly, daily, realtime
    window_size: int = 1000
    min_reference_size: int = 100
    
    # Alerts
    send_alerts: bool = True
    alert_channels: List[str] = field(default_factory=lambda: ["in_app"])
    
    # Retention
    history_days: int = 90


@dataclass
class MonitoringJob:
    """A monitoring job configuration."""
    job_id: str
    model_config: ModelMonitorConfig
    enabled: bool = True
    schedule: str = "0 * * * *"  # Cron expression


# Predefined configurations
DEFAULT_NUMERICAL_CONFIG = ColumnConfig(
    name="feature",
    column_type=MetricType.NUMERICAL,
    drift_method=DriftMethod.PSI,
    thresholds={"info": 0.1, "warning": 0.2, "critical": 0.3}
)

DEFAULT_CATEGORICAL_CONFIG = ColumnConfig(
    name="category",
    column_type=MetricType.CATEGORICAL,
    drift_method=DriftMethod.KL_DIVERGENCE,
    thresholds={"info": 0.15, "warning": 0.25, "critical": 0.4}
)


def create_classification_monitor(
    model_id: str,
    reference_data_path: str,
    numerical_features: List[str],
    categorical_features: List[str],
    prediction_column: str = "prediction",
    actual_column: str = "actual"
) -> ModelMonitorConfig:
    """Create a standard classification model monitor."""
    
    columns = []
    
    # Add numerical features
    for feature in numerical_features:
        columns.append(ColumnConfig(
            name=feature,
            column_type=MetricType.NUMERICAL,
            drift_method=DriftMethod.PSI
        ))
    
    # Add categorical features
    for feature in categorical_features:
        columns.append(ColumnConfig(
            name=feature,
            column_type=MetricType.CATEGORICAL,
            drift_method=DriftMethod.KL_DIVERGENCE
        ))
    
    return ModelMonitorConfig(
        model_id=model_id,
        model_type="classification",
        reference_path=reference_data_path,
        columns=columns,
        prediction_column=prediction_column,
        actual_column=actual_column,
        probability_columns=["probability"],
        check_frequency="hourly"
    )


def create_regression_monitor(
    model_id: str,
    reference_data_path: str,
    features: List[str],
    target_column: str = "target"
) -> ModelMonitorConfig:
    """Create a standard regression model monitor."""
    
    columns = [
        ColumnConfig(
            name=feature,
            column_type=MetricType.NUMERICAL,
            drift_method=DriftMethod.KS_TEST
        )
        for feature in features
    ]
    
    return ModelMonitorConfig(
        model_id=model_id,
        model_type="regression",
        reference_path=reference_data_path,
        columns=columns,
        prediction_column="prediction",
        actual_column=target_column
    )


def create_llm_monitor(
    model_id: str,
    text_columns: List[str],
    quality_metrics: List[str] = None
) -> ModelMonitorConfig:
    """Create a monitor for LLM-based models."""
    
    if quality_metrics is None:
        quality_metrics = ["faithfulness", "relevance", "coherence"]
    
    columns = [
        ColumnConfig(
            name=col,
            column_type=MetricType.TEXT,
            drift_method=DriftMethod.LLM_JUDGE,
            max_length=2000
        )
        for col in text_columns
    ]
    
    # Add quality metric columns
    for metric in quality_metrics:
        columns.append(ColumnConfig(
            name=f"quality_{metric}",
            column_type=MetricType.PROBABILITY,
            drift_method=DriftMethod.EWMA,
            thresholds={"info": 0.05, "warning": 0.1, "critical": 0.2}
        ))
    
    return ModelMonitorConfig(
        model_id=model_id,
        model_type="llm",
        columns=columns,
        check_frequency="daily"
    )


# Export configurations for use in monitoring jobs
MONITOR_CONFIGS = {
    "classification_standard": create_classification_monitor,
    "regression_standard": create_regression_monitor,
    "llm_quality": create_llm_monitor
}