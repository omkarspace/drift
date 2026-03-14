"""Initial migration - create all tables

Revision ID: 001_initial
Revises: 
Create Date: 2024-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '001_initial'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    model_status_enum = postgresql.ENUM(
        'active', 'deprecated', 'archived', 'testing',
        name='modelstatus',
        create_type=False
    )
    model_status_enum.create(op.get_bind(), checkfirst=True)
    
    alert_severity_enum = postgresql.ENUM(
        'info', 'warning', 'critical',
        name='alertseverity',
        create_type=False
    )
    alert_severity_enum.create(op.get_bind(), checkfirst=True)
    
    # Create users table
    op.create_table(
        'users',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('username', sa.String(255), unique=True, nullable=False),
        sa.Column('email', sa.String(255), unique=True, nullable=False),
        sa.Column('password_hash', sa.String(255), nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('is_superuser', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), onupdate=sa.func.now()),
    )
    
    # Create api_keys table
    op.create_table(
        'api_keys',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('key_hash', sa.String(255), unique=True, nullable=False),
        sa.Column('user_id', sa.String(36), sa.ForeignKey('users.id')),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('rate_limit', sa.Integer(), default=1000),
        sa.Column('expires_at', sa.DateTime(), nullable=True),
        sa.Column('last_used_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
    )
    
    # Create model_metadata table
    op.create_table(
        'model_metadata',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('version', sa.String(50), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('model_type', sa.String(100), nullable=False),
        sa.Column('framework', sa.String(100), nullable=True),
        sa.Column('status', model_status_enum, default='testing'),
        sa.Column('accuracy', sa.Float(), nullable=True),
        sa.Column('precision', sa.Float(), nullable=True),
        sa.Column('recall', sa.Float(), nullable=True),
        sa.Column('f1_score', sa.Float(), nullable=True),
        sa.Column('training_data_version', sa.String(100), nullable=True),
        sa.Column('feature_names', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('model_path', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.Column('deployed_at', sa.DateTime(), nullable=True),
    )
    op.create_index('idx_model_version', 'model_metadata', ['name', 'version'], unique=True)
    op.create_index('idx_model_status', 'model_metadata', ['status'])
    
    # Create predictions table
    op.create_table(
        'predictions',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('model_id', sa.String(36), sa.ForeignKey('model_metadata.id')),
        sa.Column('features', postgresql.JSON(astext_type=sa.Text()), nullable=False),
        sa.Column('prediction', sa.Integer(), nullable=False),
        sa.Column('prediction_proba', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('prediction_latency_ms', sa.Float(), nullable=True),
        sa.Column('request_id', sa.String(36), nullable=True),
        sa.Column('api_key_id', sa.String(36), sa.ForeignKey('api_keys.id')),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index('idx_prediction_model', 'predictions', ['model_id'])
    op.create_index('idx_prediction_created', 'predictions', ['created_at'])
    
    # Create model_performance table
    op.create_table(
        'model_performance',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('model_id', sa.String(36), sa.ForeignKey('model_metadata.id')),
        sa.Column('accuracy', sa.Float(), nullable=True),
        sa.Column('precision_score', sa.Float(), nullable=True),
        sa.Column('recall_score', sa.Float(), nullable=True),
        sa.Column('f1_score', sa.Float(), nullable=True),
        sa.Column('data_drift_score', sa.Float(), nullable=True),
        sa.Column('prediction_drift_score', sa.Float(), nullable=True),
        sa.Column('data_quality_score', sa.Float(), nullable=True),
        sa.Column('sample_size', sa.Integer(), nullable=True),
        sa.Column('time_window_start', sa.DateTime(), nullable=False),
        sa.Column('time_window_end', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index('idx_performance_model', 'model_performance', ['model_id'])
    op.create_index('idx_performance_time', 'model_performance', ['time_window_start', 'time_window_end'])
    
    # Create alert_config table
    op.create_table(
        'alert_configs',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('user_id', sa.String(36), sa.ForeignKey('users.id')),
        sa.Column('model_id', sa.String(36), sa.ForeignKey('model_metadata.id'), nullable=True),
        sa.Column('alert_type', sa.String(100), nullable=False),
        sa.Column('metric_name', sa.String(100), nullable=False),
        sa.Column('threshold', sa.Float(), nullable=False),
        sa.Column('condition', sa.String(20), nullable=False),  # 'above' or 'below'
        sa.Column('severity', alert_severity_enum, default='warning'),
        sa.Column('enabled', sa.Boolean(), default=True),
        sa.Column('slack_webhook', sa.String(500), nullable=True),
        sa.Column('email_recipients', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('pagerduty_key', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('idx_alert_model', 'alert_configs', ['model_id'])
    op.create_index('idx_alert_enabled', 'alert_configs', ['enabled'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('alert_configs')
    op.drop_table('model_performance')
    op.drop_table('predictions')
    op.drop_table('model_metadata')
    op.drop_table('api_keys')
    op.drop_table('users')
    
    # Drop enum types
    op.execute('DROP TYPE IF EXISTS alertseverity')
    op.execute('DROP TYPE IF EXISTS modelstatus')
