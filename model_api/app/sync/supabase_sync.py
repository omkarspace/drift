"""
Supabase User Sync Utility
Keeps local database in sync with Supabase Auth users
"""

import os
import logging
from typing import Optional, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)


class UserSyncManager:
    """
    Manages synchronization between Supabase Auth users and local database.
    
    This utility:
    - Creates local user records when Supabase users first authenticate
    - Updates user metadata from Supabase
    - Handles user deletion/disabling
    - Maps Supabase user IDs to local user records
    """
    
    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "")
        self.supabase_service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    
    async def sync_user_on_login(self, supabase_user_id: str, email: Optional[str] = None) -> Dict[str, Any]:
        """
        Sync user on login - create or update local user record.
        
        This is called when a user logs in via Supabase Auth.
        It creates a local user record if one doesn't exist,
        or updates the existing record with latest Supabase data.
        
        Args:
            supabase_user_id: Supabase user ID (UUID)
            email: User's email address
            
        Returns:
            Local user record dict
        """
        logger.info(f"Syncing user on login: {supabase_user_id}")
        
        # Try to find existing local user
        local_user = await self._find_local_user(supabase_user_id)
        
        if local_user:
            # Update existing user
            local_user = await self._update_local_user(supabase_user_id, email)
            logger.info(f"Updated existing local user: {local_user.get('id')}")
        else:
            # Create new local user
            local_user = await self._create_local_user(supabase_user_id, email)
            logger.info(f"Created new local user: {local_user.get('id')}")
        
        return local_user
    
    async def _find_local_user(self, supabase_user_id: str) -> Optional[Dict[str, Any]]:
        """
        Find local user by Supabase user ID.
        
        In a real implementation, this would query the local database.
        """
        # This would typically query the local users table
        # For now, return None to indicate no existing user
        return None
    
    async def _create_local_user(self, supabase_user_id: str, email: Optional[str]) -> Dict[str, Any]:
        """
        Create a new local user record.
        
        In a real implementation, this would insert into the local database.
        """
        # Create user in local database
        # This is a placeholder - actual implementation depends on your database setup
        
        local_user = {
            "id": supabase_user_id,
            "email": email,
            "username": email.split("@")[0] if email else f"user_{supabase_user_id[:8]}",
            "is_active": True,
            "is_admin": False,
            "created_at": datetime.utcnow().isoformat(),
            "supabase_id": supabase_user_id,
        }
        
        # TODO: Insert into local database
        # Example SQL:
        # INSERT INTO users (id, email, username, is_active, created_at, supabase_id)
        # VALUES (:id, :email, :username, :is_active, :created_at, :supabase_id)
        
        return local_user
    
    async def _update_local_user(self, supabase_user_id: str, email: Optional[str]) -> Dict[str, Any]:
        """
        Update existing local user record.
        
        In a real implementation, this would update the local database.
        """
        # Update user in local database
        # This is a placeholder - actual implementation depends on your database setup
        
        local_user = {
            "id": supabase_user_id,
            "email": email,
            "updated_at": datetime.utcnow().isoformat(),
        }
        
        # TODO: Update local database
        # Example SQL:
        # UPDATE users SET email = :email, updated_at = :updated_at
        # WHERE supabase_id = :supabase_user_id
        
        return local_user
    
    async def handle_user_deleted(self, supabase_user_id: str) -> None:
        """
        Handle Supabase user deletion.
        
        When a user is deleted from Supabase Auth,
        we can choose to either:
        - Delete the local user record
        - Disable the local user (recommended for data integrity)
        
        Args:
            supabase_user_id: Supabase user ID
        """
        logger.info(f"Handling user deletion: {supabase_user_id}")
        
        # Recommended: Disable local user rather than delete
        # This preserves historical data (predictions, etc.)
        
        # TODO: Update local database
        # Example SQL:
        # UPDATE users SET is_active = false, updated_at = :updated_at
        # WHERE supabase_id = :supabase_user_id
        
        logger.warning(f"Disabled local user for deleted Supabase user: {supabase_user_id}")
    
    async def get_local_user_by_supabase_id(self, supabase_user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get local user record by Supabase ID.
        
        Args:
            supabase_user_id: Supabase user ID
            
        Returns:
            Local user record or None
        """
        # TODO: Query local database
        # Example SQL:
        # SELECT * FROM users WHERE supabase_id = :supabase_user_id AND is_active = true
        
        return None
    
    async def map_supabase_user_to_local(self, supabase_user_id: str) -> Optional[int]:
        """
        Map Supabase user ID to local user ID.
        
        This is useful for foreign key relationships in local tables.
        
        Args:
            supabase_user_id: Supabase user ID
            
        Returns:
            Local user ID (integer) or None
        """
        user = await self.get_local_user_by_supabase_id(supabase_user_id)
        return user.get("id") if user else None


# Global instance
user_sync_manager = UserSyncManager()


# Convenience functions
async def sync_user_on_login(supabase_user_id: str, email: Optional[str] = None) -> Dict[str, Any]:
    """Sync user on login"""
    return await user_sync_manager.sync_user_on_login(supabase_user_id, email)


async def handle_user_deleted(supabase_user_id: str) -> None:
    """Handle user deletion"""
    await user_sync_manager.handle_user_deleted(supabase_user_id)


async def get_local_user_id(supabase_user_id: str) -> Optional[int]:
    """Get local user ID from Supabase ID"""
    return await user_sync_manager.map_supabase_user_to_local(supabase_user_id)
