"""
Unit tests for Redis key namespacing by tenant.
"""

import pytest
from unittest.mock import MagicMock, patch
from app.cache import RedisCache
from app.database import current_tenant_id

class TestRedisNamespacing:
    
    @pytest.fixture
    def mock_redis(self):
        return MagicMock()

    @pytest.fixture
    def cache(self, mock_redis):
        return RedisCache(mock_redis)

    def test_key_namespacing_with_tenant(self, cache, mock_redis):
        """Verify that keys are prefixed with the current tenant ID."""
        tenant_id = "test-tenant-123"
        current_tenant_id.set(tenant_id)
        
        cache.set("mykey", "myvalue")
        
        # Verify the key passed to redis.set was prefixed
        expected_key = f"tenant:{tenant_id}:mykey"
        mock_redis.set.assert_called_once()
        args, _ = mock_redis.set.call_args
        assert args[0] == expected_key
        
        current_tenant_id.set(None)

    def test_key_namespacing_without_tenant(self, cache, mock_redis):
        """Verify that keys use 'global' prefix when no tenant is set."""
        current_tenant_id.set(None)
        
        cache.set("mykey", "myvalue")
        
        expected_key = "tenant:global:mykey"
        mock_redis.set.assert_called_once()
        args, _ = mock_redis.set.call_args
        assert args[0] == expected_key

    def test_get_namespacing(self, cache, mock_redis):
        """Verify that get also uses the prefixed key."""
        tenant_id = "test-tenant-456"
        current_tenant_id.set(tenant_id)
        
        cache.get("somekey")
        
        expected_key = f"tenant:{tenant_id}:somekey"
        mock_redis.get.assert_called_once_with(expected_key)
        
        current_tenant_id.set(None)
