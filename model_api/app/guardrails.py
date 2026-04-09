import re
import logging
from typing import Dict, List, Any, Optional, Tuple
import numpy as np

logger = logging.getLogger(__name__)

class GuardrailResult:
    def __init__(self, safe: bool, violations: List[str], metadata: Dict[str, Any] = None):
        self.safe = safe
        self.violations = violations
        self.metadata = metadata or {}

class Guardrails:
    """
    Active Monitoring Guardrails for Tabular and LLM data.
    """
    
    def __init__(self, reference_stats: Dict[str, Dict[str, float]] = None):
        # reference_stats: {"feature_name": {"mean": 0.0, "std": 1.0}}
        self.reference_stats = reference_stats or {}
        
        # PII Regex patterns
        self.pii_patterns = {
            "email": re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'),
            "phone": re.compile(r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'),
            "credit_card": re.compile(r'\b(?:\d[ -]*?){13,16}\b'),
        }

    def check_tabular_ood(self, features: Dict[str, float], threshold: float = 3.0) -> Tuple[bool, List[str]]:
        """
        Check for Out-of-Distribution (OOD) values using Z-score.
        Returns (is_ood, list_of_violated_features)
        """
        violations = []
        for feature, value in features.items():
            if feature in self.reference_stats:
                stats = self.reference_stats[feature]
                mean = stats.get("mean", 0)
                std = stats.get("std", 1)
                
                if std > 0:
                    z_score = abs((value - mean) / std)
                    if z_score > threshold:
                        violations.append(f"OOD: {feature} (z-score={z_score:.2f})")
        
        return len(violations) > 0, violations

    def check_llm_pii(self, text: str) -> Tuple[bool, List[str]]:
        """Check for PII content in text"""
        violations = []
        for pii_type, pattern in self.pii_patterns.items():
            if pattern.search(text):
                violations.append(f"PII: {pii_type} detected")
        
        return len(violations) > 0, violations

    def check_llm_toxicity(self, text: str) -> Tuple[bool, List[str]]:
        """Placeholder for Toxicity check (would ideally use a model)"""
        # Basic keyword list for demonstration
        toxic_keywords = ["badword1", "badword2"] # Expand as needed
        violations = []
        for word in toxic_keywords:
            if word.lower() in text.lower():
                violations.append(f"Toxicity: keyword '{word}' detected")
        
        return len(violations) > 0, violations

    def validate_request(self, payload: Dict[str, Any], data_type: str = "tabular") -> GuardrailResult:
        """Run all applicable guardrails"""
        violations = []
        
        if data_type == "tabular":
            is_ood, ood_violations = self.check_tabular_ood(payload)
            violations.extend(ood_violations)
        elif data_type == "llm":
            # Check prompt
            prompt = payload.get("prompt", "")
            is_pii, pii_violations = self.check_llm_pii(prompt)
            violations.extend(pii_violations)
            
            is_toxic, toxic_violations = self.check_llm_toxicity(prompt)
            violations.extend(toxic_violations)
        
        return GuardrailResult(
            safe=len(violations) == 0,
            violations=violations
        )

# Global guardrail instance with Iris defaults for now
# In a real app, these stats would be loaded from a DB per model
iris_stats = {
    "sepal_length": {"mean": 5.84, "std": 0.83},
    "sepal_width": {"mean": 3.05, "std": 0.43},
    "petal_length": {"mean": 3.76, "std": 1.76},
    "petal_width": {"mean": 1.20, "std": 0.76},
}
guardrail_service = Guardrails(reference_stats=iris_stats)
