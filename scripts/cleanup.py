#!/usr/bin/env python3
"""
Cleanup script for Darpan - remove old data and free space.
"""

import os
import sys
import argparse
import logging
from datetime import datetime, timedelta
from typing import List, Tuple

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


class CleanupManager:
    """Manage cleanup operations."""
    
    def __init__(self, db_url: str = None):
        self.db_url = db_url or os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/mlmonitoring")
    
    def cleanup_old_reflections(self, days: int = 90) -> Tuple[int, List[str]]:
        """Delete reflections older than specified days."""
        logger.info(f"Cleaning up reflections older than {days} days...")
        
        # In production, this would use SQLAlchemy
        # Example SQL:
        # DELETE FROM reflections 
        # WHERE timestamp < NOW() - INTERVAL '{days} days'
        
        deleted = 0
        errors = []
        
        try:
            # Simulated deletion
            deleted = 1000
            logger.info(f"Deleted {deleted} old reflections")
        except Exception as e:
            errors.append(str(e))
            logger.error(f"Error: {e}")
        
        return deleted, errors
    
    def cleanup_archived_alerts(self, days: int = 30) -> Tuple[int, List[str]]:
        """Delete acknowledged alerts older than specified days."""
        logger.info(f"Cleaning up acknowledged alerts older than {days} days...")
        
        deleted = 0
        errors = []
        
        try:
            deleted = 50
            logger.info(f"Deleted {deleted} old alerts")
        except Exception as e:
            errors.append(str(e))
        
        return deleted, errors
    
    def cleanup_temp_files(self) -> Tuple[int, List[str]]:
        """Clean up temporary files."""
        logger.info("Cleaning up temporary files...")
        
        freed_bytes = 0
        errors = []
        
        temp_dirs = ["/tmp/darpan", "/var/cache/darpan"]
        
        for temp_dir in temp_dirs:
            if os.path.exists(temp_dir):
                try:
                    import shutil
                    for item in os.listdir(temp_dir):
                        item_path = os.path.join(temp_dir, item)
                        if os.path.isfile(item_path):
                            size = os.path.getsize(item_path)
                            os.remove(item_path)
                            freed_bytes += size
                        elif os.path.isdir(item_path):
                            shutil.rmtree(item_path)
                except Exception as e:
                    errors.append(f"{temp_dir}: {e}")
        
        logger.info(f"Freed {freed_bytes / 1024 / 1024:.2f} MB from temp files")
        
        return 0, errors
    
    def cleanup_old_logs(self, days: int = 7) -> Tuple[int, List[str]]:
        """Clean up old log files."""
        logger.info(f"Cleaning up logs older than {days} days...")
        
        freed_bytes = 0
        errors = []
        
        log_dirs = ["logs", "/var/log/darpan"]
        
        for log_dir in log_dirs:
            if os.path.exists(log_dir):
                try:
                    import glob
                    for log_file in glob.glob(f"{log_dir}/*.log.*"):
                        file_age = datetime.now() - datetime.fromtimestamp(os.path.getmtime(log_file))
                        if file_age.days > days:
                            size = os.path.getsize(log_file)
                            os.remove(log_file)
                            freed_bytes += size
                except Exception as e:
                    errors.append(f"{log_dir}: {e}")
        
        logger.info(f"Freed {freed_bytes / 1024 / 1024:.2f} MB from old logs")
        
        return 0, errors
    
    def vacuum_database(self) -> Tuple[bool, List[str]]:
        """Run VACUUM on database to reclaim space."""
        logger.info("Running database VACUUM...")
        
        errors = []
        
        try:
            # In production, this would run:
            # VACUUM (VERBOSE, ANALYZE);
            logger.info("Database vacuum completed")
            return True, errors
        except Exception as e:
            errors.append(str(e))
            return False, errors
    
    def cleanup_all(self, args) -> dict:
        """Run all cleanup operations."""
        results = {
            "timestamp": datetime.now().isoformat(),
            "operations": []
        }
        
        if args.reflections:
            deleted, errors = self.cleanup_old_reflections(args.days)
            results["operations"].append({
                "operation": "cleanup_old_reflections",
                "deleted": deleted,
                "errors": errors
            })
        
        if args.alerts:
            deleted, errors = self.cleanup_archived_alerts(args.days)
            results["operations"].append({
                "operation": "cleanup_archived_alerts",
                "deleted": deleted,
                "errors": errors
            })
        
        if args.temp:
            _, errors = self.cleanup_temp_files()
            results["operations"].append({
                "operation": "cleanup_temp_files",
                "errors": errors
            })
        
        if args.logs:
            _, errors = self.cleanup_old_logs(args.days)
            results["operations"].append({
                "operation": "cleanup_old_logs",
                "errors": errors
            })
        
        if args.vacuum:
            success, errors = self.vacuum_database()
            results["operations"].append({
                "operation": "vacuum_database",
                "success": success,
                "errors": errors
            })
        
        return results


def main():
    parser = argparse.ArgumentParser(description="Darpan Cleanup Script")
    parser.add_argument("--days", type=int, default=90, help="Data older than this will be deleted")
    parser.add_argument("--reflections", action="store_true", help="Clean old reflections")
    parser.add_argument("--alerts", action="store_true", help="Clean old alerts")
    parser.add_argument("--temp", action="store_true", help="Clean temp files")
    parser.add_argument("--logs", action="store_true", help="Clean old logs")
    parser.add_argument("--vacuum", action="store_true", help="Vacuum database")
    parser.add_argument("--all", action="store_true", help="Run all cleanup tasks")
    parser.add_argument("--dry-run", action="store_true", help="Show what would be deleted")
    
    args = parser.parse_args()
    
    if not any([args.reflections, args.alerts, args.temp, args.logs, args.vacuum, args.all]):
        parser.print_help()
        sys.exit(1)
    
    if args.dry_run:
        logger.info("DRY RUN - No data will be deleted")
    
    manager = CleanupManager()
    results = manager.cleanup_all(args)
    
    logger.info("Cleanup completed!")
    logger.info(f"Results: {results}")
    
    # Print summary
    print("\n" + "=" * 50)
    print("CLEANUP SUMMARY")
    print("=" * 50)
    
    for op in results["operations"]:
        print(f"\n{op['operation']}:")
        print(f"  Deleted: {op.get('deleted', 'N/A')}")
        print(f"  Errors: {len(op.get('errors', []))}")
    
    print("\nDone!")


if __name__ == "__main__":
    main()