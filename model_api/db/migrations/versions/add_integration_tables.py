"""
Add API keys, webhooks, and notifications tables.

Revision ID: add_integration_tables
Revises: 
Create Date: 2024-01-20
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = 'add_integration_tables'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # API Keys table
    op.create_table(
        'api_keys',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('key_hash', sa.String(), nullable=False),
        sa.Column('key_prefix', sa.String(), nullable=False),
        sa.Column('scopes', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('workspace_id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=True),
        sa.Column('last_used_at', sa.DateTime(), nullable=True),
        sa.Column('rotated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_api_keys_workspace_id', 'api_keys', ['workspace_id'])
    op.create_index('ix_api_keys_user_id', 'api_keys', ['user_id'])
    
    # Webhooks table
    op.create_table(
        'webhooks',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('url', sa.String(), nullable=False),
        sa.Column('events', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('secret', sa.String(), nullable=True),
        sa.Column('enabled', sa.Boolean(), default=True),
        sa.Column('workspace_id', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('last_triggered_at', sa.DateTime(), nullable=True),
        sa.Column('failure_count', sa.Integer(), default=0),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_webhooks_workspace_id', 'webhooks', ['workspace_id'])
    
    # Notifications table
    op.create_table(
        'notifications',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('type', sa.String(), nullable=False),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('severity', sa.String(), nullable=False),
        sa.Column('model_id', sa.String(), nullable=True),
        sa.Column('workspace_id', sa.String(), nullable=False),
        sa.Column('read', sa.Boolean(), default=False),
        sa.Column('action_url', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_notifications_workspace_id', 'notifications', ['workspace_id'])
    op.create_index('ix_notifications_read', 'notifications', ['read'])
    
    # Notification preferences table
    op.create_table(
        'notification_preferences',
        sa.Column('workspace_id', sa.String(), nullable=False, primary_key=True),
        sa.Column('email_enabled', sa.Boolean(), default=True),
        sa.Column('slack_enabled', sa.Boolean(), default=True),
        sa.Column('in_app_enabled', sa.Boolean(), default=True),
        sa.Column('digest_frequency', sa.String(), default='realtime'),
        sa.Column('updated_at', sa.DateTime(), nullable=False)
    )


def downgrade():
    op.drop_table('notification_preferences')
    op.drop_table('notifications')
    op.drop_table('webhooks')
    op.drop_table('api_keys')