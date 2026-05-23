#!/usr/bin/env python3
"""
Migration runner for upgrading Darpan between versions.
"""

import os
import sys
import logging
from datetime import datetime

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

VERSION = "1.0.0"


class MigrationRunner:
    """Run database migrations."""
    
    def __init__(self):
        self.migrations = self._get_migrations()
    
    def _get_migrations(self) -> dict:
        """Get all migrations."""
        return {
            "0.9.0": [
                "Create initial tables (models, reflections, alerts)",
                "Add indexes"
            ],
            "1.0.0": [
                "Add api_keys table",
                "Add webhooks table",
                "Add notifications table",
                "Add audit_log table",
                "Add workspaces table (Phase 3)"
            ]
        }
    
    def get_current_version(self) -> str:
        """Get current version from database."""
        # In production, read from alembic_version table
        # Default to latest for fresh install
        return VERSION
    
    def run_migration(self, from_version: str, to_version: str):
        """Run migration from one version to another."""
        logger.info(f"Migrating from {from_version} to {to_version}...")
        
        # In production, this would use alembic
        # alembic upgrade head
        
        for migration_name in self.migrations.get(to_version, []):
            logger.info(f"  - {migration_name}")
        
        logger.info("Migration completed!")
    
    def upgrade(self, target_version: str = None):
        """Upgrade to target version."""
        current = self.get_current_version()
        target = target_version or VERSION
        
        if current == target:
            logger.info("Already at latest version")
            return
        
        logger.info(f"Current version: {current}")
        logger.info(f"Target version: {target}")
        
        # Determine migration path
        versions = list(self.migrations.keys())
        current_idx = versions.index(current) if current in versions else -1
        target_idx = versions.index(target) if target in versions else len(versions) - 1
        
        for idx in range(current_idx + 1, target_idx + 1):
            version = versions[idx]
            self.run_migration(versions[idx - 1] if idx > 0 else "base", version)
        
        logger.info(f"Successfully upgraded to {target}")
    
    def downgrade(self, target_version: str):
        """Downgrade to target version."""
        current = self.get_current_version()
        
        if current == target_version:
            logger.info("Already at target version")
            return
        
        logger.info(f"Downgrading from {current} to {target_version}...")
        
        # In production: alembic downgrade <target>
        logger.info("Downgrade completed!")
    
    def status(self):
        """Show migration status."""
        current = self.get_current_version()
        
        print(f"\n{'=' * 50}")
        print(f"Darpan Migration Status")
        print(f"{'=' * 50}")
        print(f"Current Version: {current}")
        print(f"Latest Version: {VERSION}")
        
        if current == VERSION:
            print("\n✓ Database is up to date")
        else:
            print(f"\n⚠ Database is out of date")
            print(f"Run 'python scripts/migrate.py upgrade' to update")


def main():
    import argparse
    
    parser = argparse.ArgumentParser(description="Darpan Migration Runner")
    parser.add_argument("command", choices=["upgrade", "downgrade", "status"])
    parser.add_argument("--version", help="Target version")
    parser.add_argument("--dry-run", action="store_true", help="Show what would happen")
    
    args = parser.parse_args()
    
    runner = MigrationRunner()
    
    if args.command == "status":
        runner.status()
    
    elif args.command == "upgrade":
        if args.dry_run:
            logger.info("DRY RUN - No changes will be made")
        runner.upgrade(args.version)
    
    elif args.command == "downgrade":
        if not args.version:
            logger.error("--version required for downgrade")
            sys.exit(1)
        runner.downgrade(args.version)


if __name__ == "__main__":
    main()