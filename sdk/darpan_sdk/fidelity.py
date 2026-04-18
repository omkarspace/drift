"""
Darpan Linguistic Fidelity Bridge
=================================

Standardized abstraction for multi-provider LLM monitoring. 
Enables "Reflexive Observation" across OpenAI, Anthropic, and Google Gemini
by normalizing disparate response schemas into the Darpan Fidelity format.
"""

import time
import uuid
import logging
from typing import Any, Dict, Optional, Union
from datetime import datetime

logger = logging.getLogger(__name__)

class LinguisticFidelityBridge:
    """
    Provider-agnostic bridge for logging LLM inference events to Darpan.
    
    Normalizes specific provider responses into a consistent observability schema.
    """
    
    def __init__(self, client: Any):
        """
        Initialize the bridge with a DarpanMirror client.
        
        Args:
            client: An instance of darpan_sdk.DarpanMirror
        """
        self.client = client

    def log_openai(
        self, 
        model_id: str, 
        prompt: str, 
        response: Any, 
        latency_ms: float,
        metadata: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Log an OpenAI completion response."""
        # Extract usage from OpenAI Response object or Dict
        usage = getattr(response, 'usage', {})
        if hasattr(usage, 'model_dump'):
            usage = usage.model_dump()
        
        prompt_tokens = usage.get('prompt_tokens', 0)
        completion_tokens = usage.get('completion_tokens', 0)
        
        # Simple cost estimation (approximate - should be configurable)
        cost_usd = (prompt_tokens * 0.03 + completion_tokens * 0.06) / 1000000 
        
        choice = response.choices[0]
        content = choice.message.content if hasattr(choice, 'message') else str(choice)
        
        return self.client.log_reflexive_prompt(
            prompt=prompt,
            response=content,
            provider="openai",
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=latency_ms,
            cost_usd=cost_usd,
            metadata=metadata
        )

    def log_anthropic(
        self, 
        model_id: str, 
        prompt: str, 
        message: Any, 
        latency_ms: float,
        metadata: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Log an Anthropic Message response."""
        usage = getattr(message, 'usage', {})
        prompt_tokens = getattr(usage, 'input_tokens', 0)
        completion_tokens = getattr(usage, 'output_tokens', 0)
        
        content = message.content[0].text if hasattr(message, 'content') else str(message)
        
        return self.client.log_reflexive_prompt(
            prompt=prompt,
            response=content,
            provider="anthropic",
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=latency_ms,
            metadata=metadata
        )

    def log_gemini(
        self, 
        model_id: str, 
        prompt: str, 
        response: Any, 
        latency_ms: float,
        metadata: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Log a Google Gemini response."""
        # Gemini usage metadata
        usage = getattr(response, 'usage_metadata', {})
        prompt_tokens = getattr(usage, 'prompt_token_count', 0)
        completion_tokens = getattr(usage, 'candidates_token_count', 0)
        
        content = response.text if hasattr(response, 'text') else str(response)
        
        return self.client.log_reflexive_prompt(
            prompt=prompt,
            response=content,
            provider="gemini",
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=latency_ms,
            metadata=metadata
        )
