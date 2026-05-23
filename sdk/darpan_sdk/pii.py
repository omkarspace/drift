"""
PII Scrubbing Module - Edge PII filtering before data leaves client infrastructure.

This module provides local PII detection and scrubbing to ensure sensitive data
never leaves the user's environment. This makes Darpan immediately SOC2 and GDPR friendly.

Usage:
    from darpan_sdk.pii import PIIScrubber
    
    scrubber = PIIScrubber()
    clean_data = scrubber.scrub_dict(sensitive_data)
"""

import re
import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger(__name__)

# Default PII patterns (industry standard)
DEFAULT_PII_PATTERNS = {
    "email": r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
    "phone_us": r'\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b',
    "phone_intl": r'\b\+[1-9]\d{1,14}\b',
    "ssn": r'\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b',
    "credit_card": r'\b(?:\d{4}[-\s]?){3}\d{4}\b',
    "ip_address": r'\b(?:\d{1,3}\.){3}\d{1,3}\b',
    "ipv6": r'\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b',
    "date_of_birth": r'\b(?:0[1-9]|1[0-2])/(?:0[1-9]|[12]\d|3[01])/(?:19|20)\d{2}\b',
    "passport_us": r'\b[A-Z]{1,2}\d{6,9}\b',
    "driver_license": r'\b[A-Z]{1,2}\d{5,8}\b',
    "bank_routing": r'\b\d{9}\b',
    "amex_card": r'\b3[47]\d{13}\b',
}

# Sensitive keywords to check in keys (for dict-based detection)
SENSITIVE_KEYWORDS = {
    "password", "secret", "token", "api_key", "apikey", "auth",
    "ssn", "social_security", "credit_card", "cc_number", "cvv",
    "date_of_birth", "dob", "birth_date", "pin", "pin_code",
    "security_question", "mother_maiden_name"
}


class PIIScrubber:
    """
    Local PII scrubber that filters sensitive data before it leaves the client.
    
    This is critical for:
    - GDPR compliance
    - SOC2 compliance
    - HIPAA readiness
    
    All scrubbing happens LOCALLY - raw data never leaves the user's infrastructure.
    """
    
    def __init__(
        self,
        custom_patterns: Optional[Dict[str, str]] = None,
        replacement: str = "[REDACTED]",
        enabled: bool = True
    ):
        """
        Initialize PII scrubber.
        
        Args:
            custom_patterns: Additional regex patterns for custom PII types
            replacement: String to replace detected PII with
            enabled: Whether scrubbing is active (can be toggled)
        """
        self.enabled = enabled
        self.replacement = replacement
        
        # Combine default and custom patterns
        self.patterns = {**DEFAULT_PII_PATTERNS, **(custom_patterns or {})}
        
        # Compile patterns for performance
        self._compiled_patterns = {
            name: re.compile(pattern, re.IGNORECASE)
            for name, pattern in self.patterns.items()
        }
        
        # Compile keyword pattern for key-based detection
        self._keyword_pattern = re.compile(
            r'(?i)(' + '|'.join(SENSITIVE_KEYWORDS) + r')',
            re.IGNORECASE
        )
    
    def is_sensitive_key(self, key: str) -> bool:
        """Check if a dictionary key indicates sensitive data."""
        return bool(self._keyword_pattern.search(key))
    
    def is_sensitive_value(self, value: Any) -> bool:
        """Heuristic check if a value might be sensitive."""
        if not isinstance(value, str):
            return False
        
        value_lower = value.lower()
        
        # Check for common sensitive patterns
        if len(value) in [9, 11, 16, 19]:  # SSN, phone, CC lengths
            if value.isdigit():
                return True
        
        if value.count('@') == 1 and '.' in value.split('@')[1]:
            return True
            
        return False
    
    def scrub_text(self, text: str) -> str:
        """Scrub PII from a text string."""
        if not self.enabled or not text or not isinstance(text, str):
            return text

        result = text
        for name, pattern in self._compiled_patterns.items():
            result = pattern.sub(self.replacement, result)
        return result

    def scrub_dict(
        self,
        data: Dict[str, Any],
        recursive: bool = True,
        check_keys: bool = True
    ) -> Dict[str, Any]:
        """Recursively scrub PII from a dictionary."""
        if not self.enabled or not data or not isinstance(data, dict):
            return data

        result = {}
        for key, value in data.items():
            if check_keys and self.is_sensitive_key(key):
                result[key] = self.replacement
                continue
            if isinstance(value, str):
                result[key] = self.scrub_text(value)
            elif recursive and isinstance(value, dict):
                result[key] = self.scrub_dict(value, recursive=True, check_keys=check_keys)
            elif recursive and isinstance(value, list):
                result[key] = self._scrub_list(value, check_keys=check_keys)
            else:
                result[key] = value
        return result

    def _scrub_list(self, data: List[Any], check_keys: bool = True) -> List[Any]:
        """Scrub PII from a list of items."""
        result = []
        for item in data:
            if isinstance(item, str):
                result.append(self.scrub_text(item))
            elif isinstance(item, dict):
                result.append(self.scrub_dict(item, check_keys=check_keys))
            elif isinstance(item, list):
                result.append(self._scrub_list(item, check_keys=check_keys))
            else:
                result.append(item)
        return result

    def scrub_features(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """Convenience method to scrub model features."""
        return self.scrub_dict(features, check_keys=True)

    def scrub_llm_content(self, prompt: str, response: str) -> tuple:
        """Scrub PII from LLM prompt/response pairs."""
        return (self.scrub_text(prompt), self.scrub_text(response))
    
    def detect_pii(self, text: str) -> List[Dict[str, Any]]:
        """
        Detect and return list of PII found in text.
        
        Useful for auditing/logging what was detected.
        
        Args:
            text: Text to analyze
            
        Returns:
            List of detected PII with type and position
        """
        findings = []
        
        for name, pattern in self._compiled_patterns.items():
            for match in pattern.finditer(text):
                findings.append({
                    "type": name,
                    "match": match.group(),
                    "start": match.start(),
                    "end": match.end()
                })
        
        return findings
    
    def disable(self):
        """Disable PII scrubbing (for testing)."""
        self.enabled = False
    
    def enable(self):
        """Enable PII scrubbing."""
        self.enabled = True


# Default scrubber instance
default_scrubber = PIIScrubber()


def scrub_dict(data: Dict[str, Any]) -> Dict[str, Any]:
    """Convenience function using default scrubber."""
    return default_scrubber.scrub_dict(data)


def scrub_text(text: str) -> str:
    """Convenience function using default scrubber."""
    return default_scrubber.scrub_text(text)


def scrub_features(features: Dict[str, Any]) -> Dict[str, Any]:
    """Convenience function using default scrubber."""
    return default_scrubber.scrub_features(features)