"""
Tests for token bucket rate limiter.
"""

from app.rate_limiter import RateLimiter, RateLimitConfig


def test_allows_within_limit():
    limiter = RateLimiter(
        RateLimitConfig(requests_per_minute=10, requests_per_day=1000)
    )
    for _ in range(10):
        status = limiter.check("user:test")
        assert status.allowed is True


def test_blocks_when_exceeded():
    limiter = RateLimiter(RateLimitConfig(requests_per_minute=3, requests_per_day=1000))
    for _ in range(3):
        limiter.check("user:limit")
    status = limiter.check("user:limit")
    assert status.allowed is False
    assert status.remaining == 0


def test_separate_keys_independent():
    limiter = RateLimiter(RateLimitConfig(requests_per_minute=2, requests_per_day=1000))
    limiter.check("user:a")
    limiter.check("user:a")
    # user:a is at limit, but user:b should still work
    status = limiter.check("user:b")
    assert status.allowed is True


def test_rate_limit_key_format():
    from app.rate_limiter import rate_limit_key

    key = rate_limit_key("user_123", "/api/v1/models")
    assert key == "user_123:/api/v1/models"


def test_daily_limit_block():
    limiter = RateLimiter(RateLimitConfig(requests_per_minute=100, requests_per_day=3))
    for _ in range(3):
        limiter.check("user:daily")
    status = limiter.check("user:daily")
    assert status.allowed is False
    assert status.limit_type == "daily"
