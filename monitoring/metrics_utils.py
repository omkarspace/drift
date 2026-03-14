"""
Monitoring Utilities Module

Helper functions for metrics management and monitoring operations.
"""

import os
import time
import json
from datetime import datetime
from typing import Dict, List, Any, Optional

import pandas as pd
import numpy as np
from prometheus_client import CollectorRegistry, Gauge, push_to_gateway


def calculate_drift_statistics(df_current: pd.DataFrame, df_reference: pd.DataFrame) -> Dict[str, float]:
    """
    Calculate drift statistics between current and reference data.
    """
    numeric_cols = df_current.select_dtypes(include=[np.number]).columns
    stats = {}
    
    for col in numeric_cols:
        if col in df_current.columns and col in df_reference.columns:
            curr_mean = df_current[col].mean()
            ref_mean = df_reference[col].mean()
            curr_std = df_current[col].std()
            ref_std = df_reference[col].std()
            
            if ref_std > 0:
                mean_shift = abs(curr_mean - ref_mean) / ref_std
            else:
                mean_shift = 0.0
            
            stats[col] = {
                'mean_shift': float(mean_shift),
                'current_mean': float(curr_mean),
                'reference_mean': float(ref_mean),
                'current_std': float(curr_std),
                'reference_std': float(ref_std),
            }
    
    return stats


def get_prediction_distribution(df: pd.DataFrame) -> Dict[int, int]:
    """Get distribution of predictions by class."""
    if 'prediction' in df.columns:
        return df['prediction'].value_counts().to_dict()
    return {}


def get_accuracy_metrics(df: pd.DataFrame) -> Dict[str, float]:
    """Calculate accuracy metrics from ground truth."""
    from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
    
    valid = df.dropna(subset=['actual', 'prediction'])
    
    if valid.empty:
        return {
            'accuracy': np.nan,
            'precision': np.nan,
            'recall': np.nan,
            'f1': np.nan,
            'samples': 0
        }
    
    y_true = valid['actual'].astype(int)
    y_pred = valid['prediction'].astype(int)
    
    metrics = {
        'accuracy': float(accuracy_score(y_true, y_pred)),
        'precision': float(precision_score(y_true, y_pred, average='weighted', zero_division=0)),
        'recall': float(recall_score(y_true, y_pred, average='weighted', zero_division=0)),
        'f1': float(f1_score(y_true, y_pred, average='weighted', zero_division=0)),
        'samples': len(valid)
    }
    
    return metrics


def push_custom_metrics(
    metrics: Dict[str, float],
    labels: Optional[Dict[str, str]] = None,
    job: str = "custom_monitor",
    gateway_url: str = "http://pushgateway:9091"
):
    """Push custom metrics to Prometheus Pushgateway."""
    registry = CollectorRegistry()
    
    for name, value in metrics.items():
        labelnames = []
        labelvalues = []
        if labels:
            labelnames = list(labels.keys())
            labelvalues = list(labels.values())
        
        g = Gauge(name, f"Custom metric: {name}", labelnames, registry=registry)
        if labels:
            g.labels(**labels).set(value)
        else:
            g.set(value)
    
    push_to_gateway(gateway_url, job=job, registry=registry)


def create_drift_report_summary(metrics: Dict[str, Any], timestamp: Optional[datetime] = None) -> str:
    """Create a text summary of drift report."""
    if timestamp is None:
        timestamp = datetime.now()
    
    lines = [
        "=" * 50,
        "ML Model Monitoring Report Summary",
        f"Generated: {timestamp.isoformat()}",
        "=" * 50,
        "",
        f"Data Drift: {metrics.get('model_data_drift', 'N/A'):.4f}",
        f"Prediction Drift: {metrics.get('model_prediction_drift', 'N/A'):.4f}",
        f"Accuracy: {metrics.get('model_accuracy', 'N/A'):.4f}",
        f"Precision: {metrics.get('model_precision', 'N/A'):.4f}",
        f"Recall: {metrics.get('model_recall', 'N/A'):.4f}",
        f"F1 Score: {metrics.get('model_f1', 'N/A'):.4f}",
        f"Missing Values: {metrics.get('model_missing_values_ratio', 'N/A'):.4f}",
        "",
    ]
    
    feature_drift = metrics.get('feature_drift', {})
    if feature_drift:
        lines.append("Feature Drift:")
        for feature, drift in feature_drift.items():
            lines.append(f"  {feature}: {drift:.4f}")
        lines.append("")
    
    lines.append("Alerts:")
    if metrics.get('model_data_drift', 0) > 0.3:
        lines.append("  WARNING: High data drift detected")
    if metrics.get('model_accuracy', 1) < 0.7:
        lines.append("  WARNING: Low model accuracy")
    if metrics.get('model_prediction_drift', 0) > 0.3:
        lines.append("  WARNING: High prediction drift")
    
    lines.append("=" * 50)
    
    return "\n".join(lines)


def load_prediction_log(log_path: str, max_rows: Optional[int] = None) -> pd.DataFrame:
    """Load prediction log with error handling."""
    if not os.path.exists(log_path):
        return pd.DataFrame()
    
    try:
        df = pd.read_csv(log_path, nrows=max_rows)
        
        numeric_cols = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width', 
                      'prediction', 'actual']
        for col in numeric_cols:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')
        
        return df
    except Exception as e:
        print(f"Error loading prediction log: {e}")
        return pd.DataFrame()


def get_time_window_metrics(df: pd.DataFrame, window_minutes: int = 60) -> pd.DataFrame:
    """Get metrics for a specific time window."""
    if 'timestamp' not in df.columns or df.empty:
        return df
    
    current_time = int(time.time())
    window_start = current_time - (window_minutes * 60)
    
    return df[df['timestamp'] >= window_start]
