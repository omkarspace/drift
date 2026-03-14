#!/bin/bash
# ============================================================================
# Database Backup and Restore Script
# 
# This script handles backup and restore operations for the PostgreSQL
# database used by the ML Model Monitoring platform.
#
# Usage:
#   ./backup_restore.sh backup           - Create a backup
#   ./backup_restore.sh restore <file>   - Restore from a backup file
#   ./backup_restore.sh list              - List available backups
#   ./backup_restore.sh schedule         - Set up cron job for automatic backups
# ============================================================================

set -euo pipefail

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
POSTGRES_HOST="${POSTGRES_HOST:-localhost}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
POSTGRES_DB="${POSTGRES_DB:-mlmonitoring}"
POSTGRES_USER="${POSTGRES_USER:-postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
S3_BUCKET="${S3_BUCKET:-}"
S3_PREFIX="${S3_PREFIX:-ml-monitoring/backups}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Generate backup filename with timestamp
generate_backup_filename() {
    local timestamp
    timestamp=$(date +"%Y%m%d_%H%M%S")
    echo "mlmonitoring_${timestamp}.sql.gz"
}

# Export database
export_db() {
    local backup_file="$1"
    
    log_info "Starting database backup..."
    
    # Set PGPASSWORD if provided
    if [ -n "${POSTGRES_PASSWORD:-}" ]; then
        export PGPASSWORD="$POSTGRES_PASSWORD"
    fi
    
    # Create backup
    pg_dump -h "$POSTGRES_HOST" \
        -p "$POSTGRES_PORT" \
        -U "$POSTGRES_USER" \
        -d "$POSTGRES_DB" \
        -F c \
        -b \
        -v \
        -f "$backup_file"
    
    log_info "Backup created: $backup_file"
    
    # Calculate and display size
    local size
    size=$(du -h "$backup_file" | cut -f1)
    log_info "Backup size: $size"
    
    # Upload to S3 if configured
    if [ -n "$S3_BUCKET" ]; then
        upload_to_s3 "$backup_file"
    fi
    
    # Clean up old backups
    cleanup_old_backups
    
    log_info "Backup completed successfully!"
}

# Upload backup to S3
upload_to_s3() {
    local backup_file="$1"
    local filename
    filename=$(basename "$backup_file")
    
    log_info "Uploading backup to S3..."
    
    aws s3 cp "$backup_file" "s3://${S3_BUCKET}/${S3_PREFIX}/${filename}"
    
    log_info "Backup uploaded to S3: s3://${S3_BUCKET}/${S3_PREFIX}/${filename}"
}

# Download backup from S3
download_from_s3() {
    local backup_file="$1"
    local filename
    filename=$(basename "$backup_file")
    
    log_info "Downloading backup from S3..."
    
    aws s3 cp "s3://${S3_BUCKET}/${S3_PREFIX}/${filename}" "$backup_file"
    
    log_info "Backup downloaded: $backup_file"
}

# Restore database
restore_db() {
    local backup_file="$1"
    
    if [ ! -f "$backup_file" ]; then
        # Try S3 if file doesn't exist locally
        if [ -n "$S3_BUCKET" ]; then
            download_from_s3 "$backup_file"
        else
            log_error "Backup file not found: $backup_file"
            exit 1
        fi
    fi
    
    log_warn "This will overwrite the current database!"
    read -p "Are you sure you want to proceed? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        log_info "Restore cancelled."
        exit 0
    fi
    
    log_info "Starting database restore..."
    
    # Set PGPASSWORD if provided
    if [ -n "${POSTGRES_PASSWORD:-}" ]; then
        export PGPASSWORD="$POSTGRES_PASSWORD"
    fi
    
    # Drop existing connections
    psql -h "$POSTGRES_HOST" \
        -p "$POSTGRES_PORT" \
        -U "$POSTGRES_USER" \
        -d postgres \
        -c "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$POSTGRES_DB' AND pid <> pg_backend_pid();" 2>/dev/null || true
    
    # Drop and recreate database
    psql -h "$POSTGRES_HOST" \
        -p "$POSTGRES_PORT" \
        -U "$POSTGRES_USER" \
        -d postgres \
        -c "DROP DATABASE IF EXISTS ${POSTGRES_DB};" || true
        
    psql -h "$POSTGRES_HOST" \
        -p "$POSTGRES_PORT" \
        -U "$POSTGRES_USER" \
        -d postgres \
        -c "CREATE DATABASE ${POSTGRES_DB};"
    
    # Restore from backup
    pg_restore -h "$POSTGRES_HOST" \
        -p "$POSTGRES_PORT" \
        -U "$POSTGRES_USER" \
        -d "$POSTGRES_DB" \
        -v \
        "$backup_file"
    
    log_info "Database restored successfully!"
}

# List available backups
list_backups() {
    log_info "Available backups in $BACKUP_DIR:"
    
    if [ -n "$S3_BUCKET" ]; then
        log_info "S3 Backups:"
        aws s3 ls "s3://${S3_BUCKET}/${S3_PREFIX}/" || true
    fi
    
    log_info "Local Backups:"
    if [ -d "$BACKUP_DIR" ]; then
        ls -lh "$BACKUP_DIR"/*.sql* 2>/dev/null || log_info "No local backups found."
    else
        log_info "Backup directory doesn't exist."
    fi
}

# Clean up old backups
cleanup_old_backups() {
    log_info "Cleaning up backups older than $RETENTION_DAYS days..."
    
    find "$BACKUP_DIR" -name "*.sql*" -mtime +"$RETENTION_DAYS" -delete
    
    log_info "Cleanup completed."
}

# Set up automatic backups via cron
setup_cron() {
    local schedule="${1:-0 2 * * *}"  # Default: 2 AM daily
    
    # Create backup script that can be run by cron
    cat > "$BACKUP_DIR/auto_backup.sh" << 'EOF'
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../.env" 2>/dev/null || true

# Run backup
"$SCRIPT_DIR/backup_restore.sh" backup

# Exit
EOF
    
    chmod +x "$BACKUP_DIR/auto_backup.sh"
    
    # Add to crontab
    (crontab -l 2>/dev/null | grep -v "backup_restore.sh"; echo "$schedule $BACKUP_DIR/auto_backup.sh") | crontab -
    
    log_info "Cron job scheduled: $schedule"
    log_info "Backup script: $BACKUP_DIR/auto_backup.sh"
}

# Show help
show_help() {
    echo "Database Backup and Restore Script"
    echo ""
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  backup           Create a database backup"
    echo "  restore <file>   Restore database from backup file"
    echo "  list            List available backups"
    echo "  schedule        Set up automatic daily backups (cron)"
    echo ""
    echo "Environment Variables:"
    echo "  BACKUP_DIR       Backup directory (default: ./backups)"
    echo "  POSTGRES_HOST    PostgreSQL host (default: localhost)"
    echo "  POSTGRES_PORT    PostgreSQL port (default: 5432)"
    echo "  POSTGRES_DB      Database name (default: mlmonitoring)"
    echo "  POSTGRES_USER    PostgreSQL user (default: postgres)"
    echo "  POSTGRES_PASSWORD  PostgreSQL password"
    echo "  RETENTION_DAYS   Days to keep backups (default: 30)"
    echo "  S3_BUCKET        S3 bucket for remote backups"
    echo "  S3_PREFIX        S3 prefix (default: ml-monitoring/backups)"
}

# Main command handler
case "${1:-}" in
    backup)
        backup_file="$BACKUP_DIR/$(generate_backup_filename)"
        export_db "$backup_file"
        ;;
    restore)
        if [ -z "${2:-}" ]; then
            log_error "Please specify a backup file to restore."
            show_help
            exit 1
        fi
        restore_db "$2"
        ;;
    list)
        list_backups
        ;;
    schedule)
        setup_cron "${2:-}"
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        log_error "Unknown command: ${1:-}"
        show_help
        exit 1
        ;;
esac
