"""
Rate limiting for API endpoints.
"""

import time
import logging
from typing import Dict, Optional
from dataclasses import dataclass, field
from collections import defaultdict

logger = logging.getLogger(__name__)


@dataclass
class RateLimitConfig:
    """Rate limit configuration."""
    requests_per_minute: int = 60
    requests_per_day: int = 10000
    burst_allowance: int = 10


@dataclass
class RateLimitStatus:
    """Current rate limit status."""
    allowed: bool
    remaining: int
    reset_at: int
    limit_type: str


class RateLimiter:
    """Token bucket rate limiter."""
    
    def __init__(self, config: Optional[RateLimitConfig] = None):
        self.config = config or RateLimitConfig()
        self._minute_buckets: Dict[str, list] = defaultdict(list)
        self._daily_buckets: Dict[str, list] = defaultdict(list)
        self._last_cleanup = time.time()
    
    def _cleanup(self):
        """Clean up old entries."""
        now = time.time()
        
        # Cleanup every minute
        if now - self._last_cleanup < 60:
            return
        
        minute_ago = now - 60
        day_ago = now - 86400
        
        for key in list(self._minute_buckets.keys()):
            self._minute_buckets[key] = [
                t for t in self._minute_buckets[key]
                if t > minute_ago
            ]
            if not self._minute_buckets[key]:
                del self._minute_buckets[key]
        
        for key in list(self._daily_buckets.keys()):
            self._daily_buckets[key] = [
                t for t in self._daily_buckets[key]
                if t > day_ago
            ]
            if not self._daily_buckets[key]:
                del self._daily_buckets[key]
        
        self._last_cleanup = now
    
    def check(self, key: str) -> RateLimitStatus:
        """Check if request is allowed."""
        self._cleanup()
        
        now = time.time()
        minute_ago = now - 60
        
        # Check minute limit
        minute_requests = [
            t for t in self._minute_buckets[key]
            if t > minute_ago
        ]
        
        if len(minute_requests) >= self.config.requests_per_minute:
            # Find oldest request to calculate reset time
            oldest = min(minute_requests) if minute_requests else now
            reset_at = int(oldest + 60)
            
            return RateLimitStatus(
                allowed=False,
                remaining=0,
                reset_at=reset_at,
                limit_type="minute"
            )
        
        # Check daily limit
        day_ago = now - 86400
        daily_requests = [
            t for t in self._daily_buckets[key]
            if t > day_ago
        ]
        
        if len(daily_requests) >= self.config.requests_per_day:
            return RateLimitStatus(
                allowed=False,
                remaining=0,
                reset_at=int(now + 86400),
                limit_type="daily"
            )
        
        # Record this request
        self._minute_buckets[key].append(now)
        self._daily_buckets[key].append(now)
        
        remaining = self.config.requests_per_minute - len(minute_requests) - 1
        
        return RateLimitStatus(
            allowed=True,
            remaining=max(0, remaining),
            reset_at=int(now + 60),
            limit_type="minute"
        )


# Global limiter instance
_limiter = RateLimiter()


def get_rate_limiter() -> RateLimiter:
    """Get the global rate limiter."""
    return _limiter


def rate_limit_key(user_id: str, endpoint: str) -> str:
    """Generate rate limit key."""
    return f"{user_id}:{endpoint}"