"""
Enhanced Darpan Monitoring Job with:
- Automated Mirror Tuning (Retraining)
- Model Registry Integration (MLflow)
- A/B Testing Support for Reflections
- Custom Metrics for Mirror Integrity
- Multiple Alert Channels
"""

# New monitoring service that exposes /metrics for Prometheus scraping
# This replaces the old push-to-gateway approach

import os
import time
import json
import logging
import smtplib
import yaml
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from typing import Dict, Any, Optional, List, Callable
from enum import Enum
from http.server import HTTPServer, BaseHTTPRequestHandler
import threading

import pandas as pd
import numpy as np
import requests

try:
    from app.retraining_trigger import retraining_service
    RETRAINING_SERVICE_AVAILABLE = True
except ImportError:
    try:
        from retraining_trigger import retraining_service
        RETRAINING_SERVICE_AVAILABLE = True
    except ImportError:
        RETRAINING_SERVICE_AVAILABLE = False

from evidently.report import Report
from evidently.metrics import (
    ColumnDriftMetric,
    DatasetDriftMetric,
    DatasetMissingValuesMetric,
    ClassificationQualityMetric,
    PredictionDriftMetric,
    ConflictPredictionMetric,
    ConflictTargetMetric,
)
from evidently.metric_preset import DataDriftPreset, DataQualityPreset, ClassificationPreset
from prometheus_client import CollectorRegistry, Gauge, Histogram, generate_latest, REGISTRY

# Try to import MLflow
try:
    import mlflow
    from mlflow.tracking import MlflowClient
    MLFLOW_AVAILABLE = True
except ImportError:
    MLFLOW_AVAILABLE = False

# Try to import Weights & Biases
try:
    import wandb
    WANDB_AVAILABLE = True
except ImportError:
    WANDB_AVAILABLE = False

# ========================
# Configuration
# ========================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Environment variables
SLACK_WEBHOOK_URL = os.getenv('SLACK_WEBHOOK_URL')
EMAIL_SMTP_HOST = os.getenv('EMAIL_SMTP_HOST', '')
EMAIL_SMTP_PORT = int(os.getenv('EMAIL_SMTP_PORT', '587'))
EMAIL_FROM = os.getenv('EMAIL_FROM', '')
EMAIL_TO = os.getenv('EMAIL_TO', '')
EMAIL_USERNAME = os.getenv('EMAIL_USERNAME', '')
EMAIL_PASSWORD = os.getenv('EMAIL_PASSWORD', '')

PAGERDUTY_KEY = os.getenv('PAGERDUTY_KEY', '')
TEAMS_WEBHOOK_URL = os.getenv('TEAMS_WEBHOOK_URL', '')
CUSTOM_WEBHOOK_URL = os.getenv('CUSTOM_WEBHOOK_URL', '')

MLFLOW_TRACKING_URI = os.getenv('MLFLOW_TRACKING_URI', 'http://localhost:5000')
WANDB_API_KEY = os.getenv('WANDB_API_KEY', '')
WANDB_PROJECT = os.getenv('WANDB_PROJECT', 'darpan-mirror')

PROM_PUSHGATEWAY_URL = os.getenv('PROM_PUSHGATEWAY_URL', 'http://pushgateway:9091')
REFERENCE_DATA = os.getenv('REFERENCE_DATA', '/data/baseline.csv')
PREDICTIONS_LOG = os.getenv('PREDICTIONS_LOG', '/data/reflections.csv')
MODEL_PATH = os.getenv('MODEL_PATH', '/app/data/model.joblib')
REPORT_DIR = os.getenv('REPORT_DIR', '/reports')

REFLECTION_THRESHOLD = float(os.getenv('REFLECTION_THRESHOLD', '0.3'))
ACCURACY_THRESHOLD = float(os.getenv('ACCURACY_THRESHOLD', '0.7'))

# Auto-Mirroring (retraining) settings
AUTO_RETRAIN_ENABLED = os.getenv('AUTO_RETRAIN_ENABLED', 'false').lower() == 'true'
RETRAIN_ACCURACY_THRESHOLD = float(os.getenv('RETRAIN_ACCURACY_THRESHOLD', '0.6'))
RETRAIN_REFLECTION_THRESHOLD = float(os.getenv('RETRAIN_REFLECTION_THRESHOLD', '0.5'))

# Custom metrics configuration file
CUSTOM_METRICS_CONFIG = os.getenv('CUSTOM_METRICS_CONFIG', '/app/config/custom_metrics.yaml')

os.makedirs(REPORT_DIR, exist_ok=True)

# Feature names will be discovered dynamically from the dataset
FEATURE_NAMES = []

def discover_features(df: pd.DataFrame, exclude: List[str] = None) -> List[str]:
    """Discover feature names from a DataFrame, excluding target and metadata columns"""
    exclude = exclude or ['target', 'prediction', 'actual', 'timestamp', 'prediction_id']
    return [col for col in df.columns if col not in exclude]


# ========================
# Enums & Models
# ========================
class AlertChannel(Enum):
    SLACK = "slack"
    EMAIL = "email"
    PAGERDUTY = "pagerduty"
    TEAMS = "teams"
    WEBHOOK = "webhook"


class ModelRegistry(Enum):
    MLFLOW = "mlflow"
    WANDB = "wandb"
    HUGGING_FACE = "huggingface"
    NONE = "none"


# ========================
# Custom Metrics System
# ========================
import re
import operator

class CustomMetricsManager:
    """Manage custom metrics from configuration with real query evaluation"""
    
    def __init__(self, config_path: str = None):
        self.config_path = config_path or CUSTOM_METRICS_CONFIG
        self.metrics = {}
        self.load_metrics()
    
    def load_metrics(self):
        """Load custom metrics from YAML config"""
        if os.path.exists(self.config_path):
            try:
                with open(self.config_path, 'r') as f:
                    config = yaml.safe_load(f)
                    self.metrics = config.get('metrics', {})
                    logger.info(f"Loaded {len(self.metrics)} custom metrics")
            except Exception as e:
                logger.warning(f"Failed to load custom metrics: {e}")
        else:
            # Default custom metrics
            self.metrics = {
                "custom_reflection_mean": {
                    "query": "avg(darpan_feature_reflection_.*)",
                    "threshold": 0.25,
                    "direction": "above",
                    "description": "Average feature reflection across all features"
                },
                "mirror_health_score": {
                    "query": "1 - darpan_missing_ratio",
                    "threshold": 0.95,
                    "direction": "above",
                    "description": "Overall mirror health score"
                }
            }
    
    def _evaluate_query(self, query: str, metrics: dict) -> float:
        """
        Evaluate a custom metric query against computed metrics.
        
        Supports:
        - Direct metric lookup: "darpan_mirror_differential"
        - Aggregations: "avg(feature_reflection)", "max(feature_reflection)", "min(feature_reflection)", "sum(feature_reflection)"
        - Arithmetic: "1 - darpan_missing_ratio", "darpan_accuracy * 100"
        - Combined: "avg(feature_reflection) + darpan_prediction_reflection"
        """
        query = query.strip()
        
        # Handle aggregation functions on feature_reflection dict
        agg_match = re.match(r'^(avg|mean|max|min|sum|count)\((.+)\)$', query, re.IGNORECASE)
        if agg_match:
            func_name = agg_match.group(1).lower()
            metric_key = agg_match.group(2).strip()
            
            # Get the metric value - might be a dict for feature_reflection
            metric_value = metrics.get(metric_key, {})
            
            if isinstance(metric_value, dict):
                values = [v for v in metric_value.values() if isinstance(v, (int, float)) and not np.isnan(v)]
                if not values:
                    return 0.0
                if func_name in ('avg', 'mean'):
                    return float(np.mean(values))
                elif func_name == 'max':
                    return float(np.max(values))
                elif func_name == 'min':
                    return float(np.min(values))
                elif func_name == 'sum':
                    return float(np.sum(values))
                elif func_name == 'count':
                    return float(len(values))
            elif isinstance(metric_value, (int, float)):
                return float(metric_value)
            return 0.0
        
        # Handle simple arithmetic expressions
        # Replace metric names with their values
        expr = query
        for key, value in sorted(metrics.items(), key=lambda x: -len(x[0])):
            if isinstance(value, dict):
                # For dict values (like feature_reflection), use avg
                dict_values = [v for v in value.values() if isinstance(v, (int, float)) and not np.isnan(v)]
                numeric_value = float(np.mean(dict_values)) if dict_values else 0.0
            elif isinstance(value, (int, float)) and not np.isnan(value):
                numeric_value = float(value)
            else:
                numeric_value = 0.0
            
            expr = expr.replace(key, str(numeric_value))
        
        # Safetly evaluate the arithmetic expression using AST
        try:
            import ast
            import operator

            # Supported operators
            operators = {
                ast.Add: operator.add,
                ast.Sub: operator.sub,
                ast.Mult: operator.mul,
                ast.Div: operator.truediv,
                ast.USub: operator.neg,
            }

            def eval_expr(node):
                if isinstance(node, ast.Num):  # <3.8
                    return node.n
                elif isinstance(node, ast.Constant):  # >=3.8
                    return node.value
                elif isinstance(node, ast.BinOp):
                    return operators[type(node.op)](eval_expr(node.left), eval_expr(node.right))
                elif isinstance(node, ast.UnaryOp):
                    return operators[type(node.op)](eval_expr(node.operand))
                else:
                    raise TypeError(f"Unsupported node type: {type(node)}")

            # Only allow safe characters and ensure it's a valid expression
            if re.match(r'^[\d\s\+\-\*\/\.\(\)]+$', expr):
                tree = ast.parse(expr, mode='eval')
                result = eval_expr(tree.body)
                return float(result) if result is not None else 0.0
        except Exception as e:
            logger.warning(f"Safe eval failed for expr '{expr}': {e}")
            pass
        
        # Fallback: try direct lookup
        if query in metrics:
            val = metrics[query]
            if isinstance(val, (int, float)) and not np.isnan(val):
                return float(val)
        
        return 0.0
    
    def evaluate(self, metrics: dict) -> dict:
        """Evaluate custom metrics against thresholds using real computed values"""
        results = {}
        for name, config in self.metrics.items():
            try:
                query = config.get('query', '')
                threshold = config.get('threshold', 0.5)
                direction = config.get('direction', 'above')
                description = config.get('description', '')
                
                value = self._evaluate_query(query, metrics)
                
                if direction == "above":
                    triggered = value > threshold
                else:
                    triggered = value < threshold
                
                results[name] = {
                    "value": round(value, 4),
                    "threshold": threshold,
                    "direction": direction,
                    "triggered": triggered,
                    "query": query,
                    "description": description
                }
            except Exception as e:
                logger.warning(f"Failed to evaluate metric {name}: {e}")
        
        return results
    
    def add_metric(self, name: str, query: str, threshold: float, direction: str = "above", description: str = ""):
        """Add a new custom metric definition"""
        self.metrics[name] = {
            "query": query,
            "threshold": threshold,
            "direction": direction,
            "description": description
        }
    
    def remove_metric(self, name: str) -> bool:
        """Remove a custom metric definition"""
        if name in self.metrics:
            del self.metrics[name]
            return True
        return False
    
    def list_metrics(self) -> dict:
        """List all custom metric definitions"""
        return dict(self.metrics)
        
        return results


# ========================
# Alert Manager
# ========================
class AlertManager:
    """Multi-channel alert manager"""
    
    def __init__(self):
        self.channels = []
        if SLACK_WEBHOOK_URL:
            self.channels.append(AlertChannel.SLACK)
        if EMAIL_SMTP_HOST and EMAIL_FROM and EMAIL_TO:
            self.channels.append(AlertChannel.EMAIL)
        if PAGERDUTY_KEY:
            self.channels.append(AlertChannel.PAGERDUTY)
        if TEAMS_WEBHOOK_URL:
            self.channels.append(AlertChannel.TEAMS)
        if CUSTOM_WEBHOOK_URL:
            self.channels.append(AlertChannel.WEBHOOK)
        
        logger.info(f"Alert channels enabled: {[c.value for c in self.channels]}")
    
    def send_alert(self, title: str, message: str, severity: str = "warning"):
        """Send alert to all configured channels"""
        for channel in self.channels:
            try:
                if channel == AlertChannel.SLACK:
                    self._send_slack(title, message, severity)
                elif channel == AlertChannel.EMAIL:
                    self._send_email(title, message)
                elif channel == AlertChannel.PAGERDUTY:
                    self._send_pagerduty(title, message, severity)
                elif channel == AlertChannel.TEAMS:
                    self._send_teams(title, message, severity)
                elif channel == AlertChannel.WEBHOOK:
                    self._send_webhook(title, message, severity)
            except Exception as e:
                logger.error(f"Failed to send alert via {channel.value}: {e}")
    
    def _send_slack(self, title: str, message: str, severity: str):
        """Send Slack notification"""
        emoji = {"info": "ℹ️", "warning": "⚠️", "critical": "🚨"}.get(severity, "ℹ️")
        
        payload = {
            "text": f"{emoji} *{title}*\n{message}",
            "blocks": [
                {
                    "type": "header",
                    "text": {"type": "plain_text", "text": f"{emoji} {title}"}
                },
                {
                    "type": "section",
                    "text": {"type": "mrkdwn", "text": message}
                }
            ]
        }
        requests.post(SLACK_WEBHOOK_URL, json=payload, timeout=10)
    
    def _send_email(self, title: str, message: str):
        """Send Email notification"""
        msg = MIMEMultipart()
        msg['From'] = EMAIL_FROM
        msg['To'] = EMAIL_TO
        msg['Subject'] = f"[Darpan Reflection] {title}"
        
        body = f"""
        <html>
        <body>
            <h2>{title}</h2>
            <p>{message}</p>
            <p>Timestamp: {datetime.now().isoformat()}</p>
        </body>
        </html>
        """
        msg.attach(MIMEText(body, 'html'))
        
        with smtplib.SMTP(EMAIL_SMTP_HOST, EMAIL_SMTP_PORT) as server:
            server.starttls()
            server.login(EMAIL_USERNAME, EMAIL_PASSWORD)
            server.send_message(msg)
    
    def _send_pagerduty(self, title: str, message: str, severity: str):
        """Send PagerDuty incident"""
        pd_severity = {"info": "info", "warning": "warning", "critical": "critical"}.get(severity, "warning")
        
        payload = {
            "routing_key": PAGERDUTY_KEY,
            "event_action": "trigger",
            "payload": {
                "summary": title,
                "severity": pd_severity,
                "source": "darpan-mirror",
                "custom_details": {"message": message}
            }
        }
        requests.post(
            "https://events.pagerduty.com/v2/enqueue",
            json=payload,
            timeout=10
        )
    
    def _send_teams(self, title: str, message: str, severity: str):
        """Send Microsoft Teams notification"""
        color = {"info": "0078D7", "warning": "FF8C00", "critical": "E81123"}.get(severity, "0078D7")
        
        payload = {
            "@type": "MessageCard",
            "@context": "http://schema.org/extensions",
            "themeColor": color,
            "summary": title,
            "sections": [{
                "activityTitle": title,
                "facts": [
                    {"name": "Message", "value": message},
                    {"name": "Timestamp", "value": datetime.now().isoformat()}
                ]
            }]
        }
        requests.post(TEAMS_WEBHOOK_URL, json=payload, timeout=10)
    
    def _send_webhook(self, title: str, message: str, severity: str):
        """Send to custom webhook"""
        payload = {
            "title": title,
            "message": message,
            "severity": severity,
            "timestamp": datetime.now().isoformat(),
            "source": "darpan-mirror"
        }
        requests.post(CUSTOM_WEBHOOK_URL, json=payload, timeout=10)


# ========================
# Model Registry Manager
# ========================
class ModelRegistryManager:
    """Manage models with MLflow or Weights & Biases"""
    
    def __init__(self, registry_type: str = "mlflow"):
        self.registry_type = registry_type
        
        if registry_type == "mlflow" and MLFLOW_AVAILABLE:
            mlflow.set_tracking_uri(MLFLOW_TRACKING_URI)
            self.client = MlflowClient()
            logger.info(f"MLflow tracking URI: {MLFLOW_TRACKING_URI}")
        elif registry_type == "wandb" and WANDB_AVAILABLE:
            wandb.init(project=WANDB_PROJECT, api_key=WANDB_API_KEY)
            logger.info(f"WandB project: {WANDB_PROJECT}")
        elif registry_type == "huggingface" and HF_HUB_AVAILABLE:
            # Hugging Face doesn't require initialization like MLflow/WandB
            # Token validation happens when needed
            logger.info("Hugging Face Hub integration enabled")
        else:
            logger.warning(f"Model registry {registry_type} not available")
    
    def log_model(self, model, metrics: dict, params: dict = None):
        """Log model to registry"""
        if self.registry_type == "mlflow" and MLFLOW_AVAILABLE:
            with mlflow.start_run():
                mlflow.log_metrics(metrics)
                if params:
                    mlflow.log_params(params)
                mlflow.sklearn.log_model(model, "model")
                logger.info("Model logged to MLflow")
         
        elif self.registry_type == "wandb" and WANDB_AVAILABLE:
            wandb.log({**metrics, **(params or {})})
            wandb.sklearn.log_model(model, "model")
            logger.info("Model logged to WandB")
            
        elif self.registry_type == "huggingface" and HF_HUB_AVAILABLE:
            # For Hugging Face, we log metrics and params but not the model itself
            # The model is assumed to already be in the HF Hub
            logger.info(f"Logging metrics to Hugging Face integration: {metrics}")
            if params:
                logger.info(f"Logging params to Hugging Face integration: {params}")
            # In a real implementation, you might create a model card or update metadata
    
    def get_best_model(self, metric: str = "accuracy") -> Optional[str]:
        """Get best model version from registry"""
        if self.registry_type == "mlflow" and MLFLOW_AVAILABLE:
            try:
                # Get best run
                df = mlflow.search_runs(order_by=[f"metrics.{metric} DESC"], max_results=1)
                if not df.empty:
                    return df.iloc[0].run_id
            except Exception as e:
                logger.warning(f"Failed to get best model: {e}")
        return None


# ========================
# A/B Testing Manager
# ========================
class ABTestManager:
    """Manage A/B testing for models"""
    
    def __init__(self):
        self.experiments = {}
        self.load_experiments()
    
    def load_experiments(self):
        """Load A/B test configurations"""
        # Default A/B test configuration
        self.experiments = {
            "default": {
                "model_a": "current",
                "model_b": "candidate",
                "traffic_split": 0.5,
                "metrics": ["accuracy", "precision", "recall"],
                "status": "active"
            }
        }
    
    def record_prediction(self, experiment: str, model_version: str, prediction: Any, actual: Any = None):
        """Record a prediction for A/B test"""
        if experiment not in self.experiments:
            return
        
        exp = self.experiments[experiment]
        key = f"{model_version}_predictions"
        
        if key not in exp:
            exp[key] = []
        
        exp[key].append({
            "prediction": prediction,
            "actual": actual,
            "timestamp": datetime.now().isoformat()
        })
    
    def evaluate_experiment(self, experiment: str) -> dict:
        """Evaluate A/B test results"""
        if experiment not in self.experiments:
            return {}
        
        exp = self.experiments[experiment]
        results = {}
        
        for model in ["a", "b"]:
            key = f"model_{model}_predictions"
            if key in exp and exp[key]:
                predictions = [p["prediction"] for p in exp[key] if p["prediction"] is not None]
                actuals = [p["actual"] for p in exp[key] if p["actual"] is not None]
                
                if predictions:
                    results[f"model_{model}"] = {
                        "n_predictions": len(predictions),
                        "n_feedback": len(actuals)
                    }
                    
                    if actuals and len(actuals) > 10:
                        from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
                        
                        results[f"model_{model}"].update({
                            "accuracy": accuracy_score(actuals, predictions[:len(actuals)]),
                            "precision": precision_score(actuals, predictions[:len(actuals)], average='weighted'),
                            "recall": recall_score(actuals, predictions[:len(actuals)], average='weighted'),
                            "f1": f1_score(actuals, predictions[:len(actuals)], average='weighted')
                        })
        
        return results


# ========================
# Auto-Retraining Manager
# ========================
class AutoRetrainManager:
    """Manage automatic model retraining"""
    
    def __init__(self):
        self.last_retrain_time = None
        self.retrain_cooldown = int(os.getenv('RETRAIN_COOLDOWN_HOURS', '24')) * 3600
    
    def should_retrain(self, metrics: dict) -> bool:
        """Check if model should be retrained"""
        if not AUTO_RETRAIN_ENABLED:
            return False
        
        # Check cooldown
        if self.last_retrain_time:
            if time.time() - self.last_retrain_time < self.retrain_cooldown:
                logger.info("Retrain cooldown active")
                return False
        
        # Check thresholds
        drift = metrics.get('darpan_mirror_differential', 0.0)
        accuracy = metrics.get('darpan_accuracy', 1.0)
        
        if drift > RETRAIN_REFLECTION_THRESHOLD:
            logger.warning(f"High reflection differential detected: {drift}, triggering mirror update")
            return True
        
        if accuracy and accuracy < RETRAIN_ACCURACY_THRESHOLD:
            logger.warning(f"Low accuracy detected: {accuracy}, triggering mirror update")
            return True
        
        return False
    
    def retrain_model(self) -> bool:
        """Perform model retraining (Mirror Update)"""
        logger.info("Starting mirror adjustment (retraining)...")
        
        try:
            from sklearn.datasets import load_iris
            from sklearn.linear_model import LogisticRegression
            from sklearn.preprocessing import StandardScaler
            from sklearn.pipeline import Pipeline
            from joblib import dump
            
            # Load data
            iris = load_iris()
            X, y = iris.data, iris.target
            
            # Train new model
            pipe = Pipeline([
                ('scaler', StandardScaler()),
                ('clf', LogisticRegression(max_iter=200, random_state=42))
            ])
            pipe.fit(X, y)
            
            # Save model
            dump(pipe, MODEL_PATH)
            
            self.last_retrain_time = time.time()
            logger.info("Model retrained successfully")
            
            return True
        except Exception as e:
            logger.error(f"Model retraining failed: {e}")
            return False


# ========================
# Main Functions
# ========================

def load_reference() -> pd.DataFrame:
    if os.path.exists(REFERENCE_DATA):
        return pd.read_csv(REFERENCE_DATA)
    cols = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width', 'prediction', 'actual']
    return pd.DataFrame(columns=cols)


def load_current() -> pd.DataFrame:
    if os.path.exists(PREDICTIONS_LOG):
        df = pd.read_csv(PREDICTIONS_LOG)
        needed = ['sepal_length','sepal_width','petal_length','petal_width','prediction','actual']
        for c in needed:
            if c not in df.columns:
                df[c] = np.nan
        return df[needed]
    cols = ['sepal_length','sepal_width','petal_length','petal_width','prediction','actual']
    return pd.DataFrame(columns=cols)


def compute_reports(reference: pd.DataFrame, current: pd.DataFrame):
    report = Report(metrics=[
        DataDriftPreset(),
        PredictionDriftMetric(),
        DatasetMissingValuesMetric(),
        ClassificationQualityMetric(),
    ])
    column_mapping = {
        'prediction': 'prediction',
        'target': 'actual',
        'numerical_features': ['sepal_length','sepal_width','petal_length','petal_width'],
    }
    report.run(reference_data=reference, current_data=current, column_mapping=column_mapping)
    return report


def extract_metrics(report) -> dict:
    """Extract metrics from Evidently report"""
    js = report.as_dict()
    result = {
        'darpan_mirror_differential': 0.0,
        'darpan_prediction_reflection': 0.0,
        'darpan_missing_ratio': 0.0,
        'darpan_accuracy': np.nan,
        'darpan_precision': np.nan,
        'darpan_recall': np.nan,
        'darpan_f1_score': np.nan,
        'feature_reflection': {},
    }
    
    try:
        for m in js['metrics']:
            if m.get('metric') == 'DataDriftTable':
                result['darpan_mirror_differential'] = float(m['result'].get('share_of_drifted_columns', 0.0))
                drift_by_column = m['result'].get('drift_by_columns', {})
                for feature, drift_info in drift_by_column.items():
                    if isinstance(drift_info, dict):
                        result['feature_reflection'][feature] = float(drift_info.get('drift_score', 0.0))
            
            if m.get('metric') == 'DatasetMissingValuesMetric':
                result['darpan_missing_ratio'] = float(
                    m['result']['current'].get('share_of_missing_values', 0.0)
                )
            
            if m.get('metric') == 'ClassificationQualityMetric':
                current = m['result']['current']
                acc = current.get('accuracy')
                if acc is not None:
                    result['darpan_accuracy'] = float(acc)
                result['darpan_precision'] = float(current.get('precision', 0))
                result['darpan_recall'] = float(current.get('recall', 0))
                result['darpan_f1_score'] = float(current.get('f1', 0))
            
            if m.get('metric') == 'PredictionDriftMetric':
                drift_score = m['result'].get('drift_score')
                if drift_score is not None:
                    result['darpan_prediction_reflection'] = float(drift_score)
    except Exception as e:
        logger.error(f'Metric extraction error: {e}')
    
    return result


# Prometheus metrics for scraping (replaces Pushgateway)
# These are module-level so they can be updated and scraped
REGISTRY = CollectorRegistry()

MODEL_MIRROR_DIFFERENTIAL = Gauge('darpan_mirror_differential', 'Overall mirror differential reflection', [], registry=REGISTRY)
MODEL_PREDICTION_REFLECTION = Gauge('darpan_prediction_reflection', 'Prediction reflection score', [], registry=REGISTRY)
MODEL_MISSING_VALUES = Gauge('darpan_missing_ratio', 'Missing values ratio', [], registry=REGISTRY)
MODEL_ACCURACY = Gauge('darpan_accuracy', 'Current accuracy', [], registry=REGISTRY)
MODEL_PRECISION = Gauge('darpan_precision', 'Model precision', [], registry=REGISTRY)
MODEL_RECALL = Gauge('darpan_recall', 'Model recall', [], registry=REGISTRY)
MODEL_F1 = Gauge('darpan_f1_score', 'Model F1 score', [], registry=REGISTRY)

# Feature-level drift metrics
FEATURE_DRIFT_GAUGES = {}

def get_feature_gauge(feature_name: str) -> Gauge:
    """Get or create a Prometheus gauge for a specific feature reflection"""
    if feature_name not in FEATURE_DRIFT_GAUGES:
        g = Gauge(
            f'darpan_feature_reflection_{feature_name.replace(".", "_")}', 
            f'Reflection drift for {feature_name}', 
            ['feature'], 
            registry=REGISTRY
        )
        FEATURE_DRIFT_GAUGES[feature_name] = g
    return FEATURE_DRIFT_GAUGES[feature_name]

# Monitoring job metrics
MONITORING_LAST_RUN = Gauge('monitoring_last_run_timestamp', 'Timestamp of last monitoring run', [], registry=REGISTRY)
MONITORING_RUN_DURATION = Histogram('monitoring_run_duration_seconds', 'Duration of monitoring run', buckets=[1, 5, 10, 30, 60, 300], registry=REGISTRY)
MONITOR_REFERENCE_DATA = Gauge('monitoring_reference_rows', 'Number of rows in reference data', [], registry=REGISTRY)
MONITOR_CURRENT_DATA = Gauge('monitoring_current_rows', 'Number of rows in current data', [], registry=REGISTRY)


class MetricsHandler(BaseHTTPRequestHandler):
    """HTTP handler for /metrics endpoint"""
    def do_GET(self):
        if self.path == '/metrics' or self.path == '/metrics/':
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain; version=0.0.4')
            self.end_headers()
            try:
                # Generate metrics from the default REGISTRY
                metrics_output = generate_latest(REGISTRY)
                self.wfile.write(metrics_output)
            except Exception as e:
                logger.error(f"Error generating metrics: {e}")
                self.send_response(500)
                self.end_headers()
        elif self.path == '/health' or self.path == '/health/':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"status": "healthy"}')
        else:
            self.send_response(404)
            self.end_headers()
    
    def log_message(self, format, *args):
        # Suppress HTTP logs
        pass


def start_metrics_server(port: int = 8001):
    """Start HTTP server for Prometheus metrics scraping"""
    server = HTTPServer(('', port), MetricsHandler)
    logger.info(f"Starting metrics server on port {port}")
    # Run in background thread
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def push_metrics(metrics: dict):
    """Update Prometheus metrics (for scraping) instead of pushing to Pushgateway"""
    global MODEL_MIRROR_DIFFERENTIAL, MODEL_PREDICTION_REFLECTION, MODEL_MISSING_VALUES
    global MODEL_ACCURACY, MODEL_PRECISION, MODEL_RECALL, MODEL_F1
    
    # Update gauge metrics
    MODEL_MIRROR_DIFFERENTIAL.set(metrics.get('darpan_mirror_differential', 0.0))
    MODEL_PREDICTION_REFLECTION.set(metrics.get('darpan_prediction_reflection', 0.0))
    
    mv = metrics.get('darpan_missing_ratio')
    MODEL_MISSING_VALUES.set(0.0 if mv is None or np.isnan(mv) else mv)
    
    acc = metrics.get('darpan_accuracy')
    if acc is not None and not np.isnan(acc):
        MODEL_ACCURACY.set(acc)
    
    precision = metrics.get('darpan_precision')
    if precision is not None and not np.isnan(precision):
        MODEL_PRECISION.set(precision)
    
    recall = metrics.get('darpan_recall')
    if recall is not None and not np.isnan(recall):
        MODEL_RECALL.set(recall)
    
    f1 = metrics.get('darpan_f1_score')
    if f1 is not None and not np.isnan(f1):
        MODEL_F1.set(f1)
    
    # Update feature-level reflection metrics
    feature_reflection = metrics.get('feature_reflection', {})
    for feature, reflection_score in feature_reflection.items():
        gauge = get_feature_gauge(feature)
        gauge.labels(feature=feature).set(reflection_score)
    
    # Update monitoring job metrics
    MONITORING_LAST_RUN.set(time.time())
    
    logger.info("Metrics updated for Prometheus scraping")


def save_reports(report):
    """Save HTML and JSON reports"""
    html_path = os.path.join(REPORT_DIR, 'last_report.html')
    report.save_html(html_path)
    
    json_path = os.path.join(REPORT_DIR, 'last_report.json')
    try:
        report.save_json(json_path)
    except Exception as e:
        logger.warning(f"Failed to save JSON report: {e}")
    
    return html_path


# Initialize managers
alert_manager = AlertManager()
custom_metrics = CustomMetricsManager()
ab_test_manager = ABTestManager()
auto_retrain = AutoRetrainManager()
# Get model registry type from environment, default to mlflow
model_registry_type = os.getenv('MODEL_REGISTRY_TYPE', 'mlflow')
model_registry = ModelRegistryManager(model_registry_type)

# Import reflection detectors
try:
    from reflection_detector import MultiTestReflectionDetector, EvidentlyMultiTestWrapper
    MULTI_TEST_DETECTOR = MultiTestReflectionDetector()
    MULTI_TEST_WRAPPER = EvidentlyMultiTestWrapper(MULTI_TEST_DETECTOR)
    MULTI_TEST_AVAILABLE = True
except ImportError:
    MULTI_TEST_AVAILABLE = False
    logger.warning("Multi-test reflection detector not available")

# Online reflection observer for streaming
try:
    from online_reflection_detector import MultiDetectorReflectionMonitor
    ONLINE_REFLECTION_MONITOR = MultiDetectorReflectionMonitor()
    ONLINE_REFLECTION_AVAILABLE = True
except ImportError:
    ONLINE_REFLECTION_AVAILABLE = False
    logger.warning("Online reflection observer not available")

# Add Prometheus metrics for multi-test reflection
if MULTI_TEST_AVAILABLE:
    DARPAN_MIRROR_DIFFERENTIAL_SCORE = Gauge('darpan_mirror_differential_score', 'Multi-test mirror differential score', [], registry=REGISTRY)
    DARPAN_MIRROR_REFLECTIVE_FEATURES = Gauge('darpan_mirror_reflective_features', 'Number of features with reflection differential', [], registry=REGISTRY)

# Online reflection metrics
if ONLINE_REFLECTION_AVAILABLE:
    ONLINE_REFLECTION_STATUS = Gauge('darpan_online_reflection_status', 'Online reflection status (0=stable, 1=warning, 2=differential)', ['detector'], registry=REGISTRY)


def run_once():
    """Run monitoring analysis once with all enhancements"""
    logger.info("Starting enhanced monitoring analysis...")
    
    # Start metrics server in background (if not already running)
    metrics_port = int(os.getenv('METRICS_PORT', '8001'))
    start_metrics_server(metrics_port)
    
    ref = load_reference()
    cur = load_current()
    
    if ref.empty:
        logger.warning("Reference data is empty, using current data as reference")
    if cur.empty:
        logger.warning("Current (prediction) data is empty, no analysis possible")
        return
    
    logger.info(f"Reference: {len(ref)} rows, Current: {len(cur)} rows")
    
    # Update data row count metrics
    MONITOR_REFERENCE_DATA.set(len(ref))
    MONITOR_CURRENT_DATA.set(len(cur))
    
    # Compute Evidently reports
    with MONITOR_RUN_DURATION.time():
        report = compute_reports(ref, cur)
    
    metrics = extract_metrics(report)
    
    # =============================================
    # Multi-test reflection detection (Priority 2)
    # =============================================
    if MULTI_TEST_AVAILABLE:
        logger.info("Running multi-test reflection detection...")
        try:
            # Discover features dynamically
            features = discover_features(cur)
            column_mapping = {
                'numerical_features': features,
            }
            
            # Run multi-test analysis
            multi_test_result = MULTI_TEST_DETECTOR.analyze_dataset(cur, ref)
            
            # Add to metrics
            metrics['darpan_mirror_differential'] = multi_test_result.dataset_reflection_score
            metrics['mirror_reflective_features'] = multi_test_result.reflected_features
            metrics['mirror_total_features'] = multi_test_result.total_features
            
            # Update Prometheus metrics
            DARPAN_MIRROR_DIFFERENTIAL_SCORE.set(multi_test_result.dataset_reflection_score)
            DARPAN_MIRROR_REFLECTIVE_FEATURES.set(multi_test_result.reflected_features)
            
            # Log results
            logger.info(f"Multi-test reflection: {multi_test_result.dataset_reflection_score:.2f}% "
                       f"({multi_test_result.reflected_features}/{multi_test_result.total_features} features)")
            
            # Check for reflection per feature
            for feature_name, feature_result in multi_test_result.feature_results.items():
                if feature_result.reflected:
                    logger.warning(f"Reflection shift detected in feature '{feature_name}': "
                                 f"score={feature_result.overall_score:.2f}, "
                                 f"tests={[t.test_name for t in feature_result.test_results if t.reflected]}")
                    
        except Exception as e:
            logger.error(f"Multi-test reflection detection failed: {e}")
    
    # =============================================
    # Online reflection detection (Priority 2)
    # =============================================
    if ONLINE_REFLECTION_AVAILABLE and 'prediction' in cur.columns:
        logger.info("Running online reflection observation...")
        try:
            # Use predictions as input to online reflection observer
            predictions = cur['prediction'].dropna().values[:100]  # Use recent predictions
            
            if len(predictions) > 10:
                # Add predictions to monitors
                ONLINE_REFLECTION_MONITOR.add_probabilities(predictions.tolist())
                
                # Get status
                status = ONLINE_REFLECTION_MONITOR.get_status_summary()
                consensus = ONLINE_REFLECTION_MONITOR.get_consensus_status()
                
                # Map status to numeric
                status_map = {'stable': 0, 'warning': 1, 'reflection': 2}
                
                for detector_name, detector_status in status.items():
                    s = 2 if detector_status['has_reflection'] else (1 if detector_status['has_warning'] else 0)
                    ONLINE_REFLECTION_STATUS.labels(detector=detector_name).set(s)
                
                metrics['online_reflection_consensus'] = status_map.get(consensus, 0)
                
                logger.info(f"Online reflection status: {consensus} - {status}")
                
                # Check if reflection differential detected
                if ONLINE_REFLECTION_MONITOR.any_reflection_detected():
                    logger.warning("Online reflection shift detected! Consider mirror tuning.")
                    
        except Exception as e:
            logger.error(f"Online reflection observation failed: {e}")
    
    # Save reports
    html_path = save_reports(report)
    logger.info(f"Reports saved: {html_path}")
    
    # Update Prometheus metrics (for scraping)
    push_metrics(metrics)
    logger.info(f"Metrics updated: {metrics}")
    
    # Evaluate custom metrics
    custom_results = custom_metrics.evaluate(metrics)
    logger.info(f"Custom metrics: {custom_results}")
    
    # Check for alerts
    alerts = []
    reflection = metrics.get('darpan_mirror_differential', 0.0)
    acc = metrics.get('darpan_accuracy')
    pred_reflection = metrics.get('darpan_prediction_reflection', 0.0)
    
    if reflection is not None and reflection > REFLECTION_THRESHOLD:
        alerts.append(f"Mirror differential high: {reflection:.2f} (> {REFLECTION_THRESHOLD})")
    
    if acc is not None and not np.isnan(acc) and acc < ACCURACY_THRESHOLD:
        alerts.append(f"Accuracy low: {acc:.2f} (< {ACCURACY_THRESHOLD})")
    
    if pred_reflection is not None and pred_reflection > REFLECTION_THRESHOLD:
        alerts.append(f"Prediction reflection high: {pred_reflection:.2f}")
    
    # Check custom metrics alerts
    for name, result in custom_results.items():
        if result.get('triggered'):
            alerts.append(f"Custom metric '{name}' threshold exceeded")
    
    # Send alerts
    if alerts:
        severity = "critical" if reflection > 0.6 else "warning"
        alert_manager.send_alert(
            "Darpan Reflection Alert",
            "\n".join(alerts),
            severity
        )
    
    # Auto-retrain check (Mirror Update)
    if auto_retrain.should_retrain(metrics):
        logger.info("Triggering automatic mirror update (retraining)...")
        if auto_retrain.retrain_model():
            # Fire the external trigger (GitHub Action / Webhook)
            if RETRAINING_SERVICE_AVAILABLE:
                retraining_service.run_trigger(
                    model_name=os.getenv("MODEL_NAME", "default_model"),
                    reflection_score=reflection,
                    metrics=metrics
                )
                
            alert_manager.send_alert(
                "Mirror Updated",
                f"Mirror automatically updated (retrained) due to differential={reflection:.2f}, accuracy={acc}",
                "info"
            )
    
    return metrics


if __name__ == '__main__':
    run_once()
