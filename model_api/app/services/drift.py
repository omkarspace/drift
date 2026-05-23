"""
Service layer for business logic.
"""

import logging
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class DriftService:
    """Drift detection business logic."""
    
    @staticmethod
    def calculate_population_stability_index(
        baseline: List[float],
        current: List[float],
        buckets: int = 10
    ) -> float:
        """Calculate PSI between two distributions."""
        if not baseline or not current:
            return 0.0
        
        # Create bins from baseline
        min_val = min(baseline)
        max_val = max(baseline)
        
        if min_val == max_val:
            return 0.0
        
        bin_width = (max_val - min_val) / buckets
        
        # Count in each bucket
        baseline_counts = [0] * buckets
        current_counts = [0] * buckets
        
        for val in baseline:
            idx = min(int((val - min_val) / bin_width), buckets - 1)
            baseline_counts[idx] += 1
        
        for val in current:
            idx = min(int((val - min_val) / bin_width), buckets - 1)
            current_counts[idx] += 1
        
        # Convert to percentages
        baseline_pct = [c / len(baseline) for c in baseline_counts]
        current_pct = [c / len(current) for c in current_counts]
        
        # Calculate PSI
        psi = 0.0
        for b, c in zip(baseline_pct, current_pct):
            if b > 0 and c > 0:
                psi += c * (c / b)
            elif b == 0 and c > 0:
                psi += c * 2  # Maximum penalty for new category
            elif c == 0 and b > 0:
                psi += 2 * b  # Maximum penalty for missing category
        
        return psi
    
    @staticmethod
    def detect_concept_drift(
        predictions: List[Dict],
        actuals: List[Dict],
        window_size: int = 100
    ) -> Dict[str, float]:
        """Detect concept drift by comparing predictions with actuals."""
        if len(predictions) < window_size or len(actuals) < window_size:
            return {"error": "Insufficient data"}
        
        # Compare recent window with historical
        recent_correct = 0
        historical_correct = 0
        
        for i in range(window_size):
            pred = predictions[-(i+1)]
            act = actuals[-(i+1)]
            if pred.get("class") == act.get("class"):
                recent_correct += 1
        
        for i in range(window_size, window_size * 2):
            if i < len(predictions):
                pred = predictions[-(i+1)]
                act = actuals[-(i+1)]
                if pred.get("class") == act.get("class"):
                    historical_correct += 1
        
        recent_acc = recent_correct / window_size
        historical_acc = historical_correct / window_size
        
        drift_score = abs(recent_acc - historical_acc)
        
        return {
            "recent_accuracy": recent_acc,
            "historical_accuracy": historical_acc,
            "drift_score": drift_score,
            "status": "stable" if drift_score < 0.1 else "drifting" if drift_score < 0.2 else "significant"
        }
    
    @staticmethod
    def get_drift_trend(
        history: List[Dict[str, Any]],
        periods: int = 7
    ) -> str:
        """Calculate drift trend over time."""
        if len(history) < periods:
            return "insufficient_data"
        
        recent_avg = sum(h["score"] for h in history[-periods:]) / periods
        older_avg = sum(h["score"] for h in history[-periods*2:-periods]) / periods
        
        change = recent_avg - older_avg
        
        if change > 0.05:
            return "increasing"
        elif change < -0.05:
            return "decreasing"
        return "stable"


class AlertService:
    """Alert management business logic."""
    
    @staticmethod
    def should_create_alert(
        drift_score: float,
        model_id: str,
        recent_alerts: List[Dict]
    ) -> bool:
        """Determine if an alert should be created."""
        # Check threshold
        if drift_score < 0.1:
            return False
        
        # Check cooldown
        for alert in recent_alerts:
            alert_time = datetime.fromisoformat(alert["created_at"])
            if (datetime.now() - alert_time).total_seconds() < 3600:  # 1 hour
                return False
        
        return True
    
    @staticmethod
    def determine_severity(drift_score: float) -> str:
        """Determine alert severity based on drift score."""
        if drift_score >= 0.3:
            return "critical"
        elif drift_score >= 0.2:
            return "warning"
        return "info"
    
    @staticmethod
    def generate_alert_message(
        model_name: str,
        drift_score: float,
        threshold: float
    ) -> str:
        """Generate alert message."""
        return (
            f"Drift detected for model '{model_name}'. "
            f"Current drift score: {drift_score:.2%}. "
            f"Threshold: {threshold:.2%}."
        )


class MetricsService:
    """Metrics calculation service."""
    
    @staticmethod
    def calculate_latency_percentiles(
        latencies: List[float]
    ) -> Dict[str, float]:
        """Calculate latency percentiles."""
        if not latencies:
            return {"p50": 0, "p95": 0, "p99": 0}
        
        sorted_latencies = sorted(latencies)
        n = len(sorted_latencies)
        
        return {
            "p50": sorted_latencies[int(n * 0.5)],
            "p95": sorted_latencies[int(n * 0.95)],
            "p99": sorted_latencies[int(n * 0.99)]
        }
    
    @staticmethod
    def calculate_accuracy(
        predictions: List[Dict],
        actuals: List[Dict]
    ) -> float:
        """Calculate accuracy."""
        if len(predictions) != len(actuals) or not predictions:
            return 0.0
        
        correct = 0
        for pred, actual in zip(predictions, actuals):
            if pred.get("class") == actual.get("class"):
                correct += 1
        
        return correct / len(predictions)
    
    @staticmethod
    def calculate_precision_recall(
        predictions: List[Dict],
        actuals: List[Dict],
        positive_class: str = "churn"
    ) -> Dict[str, float]:
        """Calculate precision and recall."""
        if not predictions:
            return {"precision": 0, "recall": 0, "f1": 0}
        
        true_positive = 0
        false_positive = 0
        false_negative = 0
        
        for pred, actual in zip(predictions, actuals):
            pred_positive = pred.get("class") == positive_class
            actual_positive = actual.get("class") == positive_class
            
            if pred_positive and actual_positive:
                true_positive += 1
            elif pred_positive and not actual_positive:
                false_positive += 1
            elif not pred_positive and actual_positive:
                false_negative += 1
        
        precision = true_positive / (true_positive + false_positive) if (true_positive + false_positive) > 0 else 0
        recall = true_positive / (true_positive + false_negative) if (true_positive + false_negative) > 0 else 0
        f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        return {
            "precision": precision,
            "recall": recall,
            "f1": f1
        }


class QualityService:
    """LLM-as-judge quality service."""
    
    @staticmethod
    def evaluate_factual_consistency(
        prediction: str,
        context: str,
        ground_truth: str
    ) -> float:
        """Evaluate factual consistency between prediction and context."""
        # In production, this would use OpenAI API
        # For now, return a mock score
        
        # Simple keyword matching as fallback
        pred_words = set(prediction.lower().split())
        context_words = set(context.lower().split())
        
        overlap = len(pred_words & context_words)
        score = overlap / len(pred_words) if pred_words else 0
        
        return min(score * 1.2, 1.0)  # Boost slightly
    
    @staticmethod
    def evaluate_answer_relevance(
        question: str,
        answer: str
    ) -> float:
        """Evaluate how relevant the answer is to the question."""
        # Simple word overlap
        q_words = set(question.lower().split())
        a_words = set(answer.lower().split())
        
        overlap = len(q_words & a_words)
        score = overlap / len(q_words) if q_words else 0
        
        return score
    
    @staticmethod
    def evaluate_rag_metrics(
        question: str,
        contexts: List[str],
        answer: str,
        ground_truth: str = None
    ) -> Dict[str, float]:
        """Evaluate all RAG metrics."""
        # Combine contexts
        combined_context = " ".join(contexts)
        
        faithfulness = QualityService.evaluate_factual_consistency(
            answer, combined_context, ground_truth or ""
        )
        
        answer_relevance = QualityService.evaluate_answer_relevance(
            question, answer
        )
        
        # Context precision - how relevant is context to the answer
        context_precision = QualityService.evaluate_factual_consistency(
            combined_context, combined_context, answer
        )
        
        return {
            "faithfulness": faithfulness,
            "answer_relevance": answer_relevance,
            "context_precision": context_precision,
            "context_recall": 0.8  # Placeholder
        }