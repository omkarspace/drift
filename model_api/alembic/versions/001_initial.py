"""Database migrations for Darpan.

Run migrations with: alembic upgrade head
Create new migration: alembic revision --autogenerate -m "description"
"""

from alembic import context
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, Text, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.dialects import postgresql

# Alembic Config
config = context.config

# Import models
from app.db.models import Base

target_metadata = Base.metadata


def get_url():
    return context.config.get_main_option("sqlalchemy.url")


def run_migrations_offline():
    """Run migrations in 'offline' mode."""
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    """Run migrations in 'online' mode."""
    engine = create_engine(get_url())
    
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata
        )
        with context.begin_transaction():
            context.run_migrations()


# ========================
# Migration Versions
# ========================

revision = '001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    """Create initial tables."""
    # Reflections table
    op.create_table(
        'reflections',
        Column('id', Integer, primary_key=True),
        Column('reflection_uuid', String(36), unique=True, nullable=False, index=True),
        Column('model_id', String(100), nullable=False, index=True),
        Column('input_data', Text),
        Column('output_data', Text),
        Column('reflection_score', Float),
        Column('mirror_differential', Float),
        Column('prediction', String(50)),
        Column('actual', String(50)),
        Column('feedback_timestamp', DateTime),
        Column('created_at', DateTime, server_default='now()'),
        Index('idx_reflections_model_created', 'model_id', 'created_at'),
    )
    
    # Alert rules table
    op.create_table(
        'alert_rules',
        Column('id', Integer, primary_key=True),
        Column('name', String(200), nullable=False),
        Column('description', Text),
        Column('metric', String(100), nullable=False),
        Column('threshold', Float, nullable=False),
        Column('severity', String(20), nullable=False),
        Column('is_active', Boolean, default=True),
        Column('created_by', String(100)),
        Column('created_at', DateTime, server_default='now()'),
        Column('updated_at', DateTime, onupdate='now()'),
    )
    
    # AB experiments table
    op.create_table(
        'ab_experiments',
        Column('id', Integer, primary_key=True),
        Column('name', String(200), nullable=False),
        Column('description', Text),
        Column('status', String(20), default='draft'),
        Column('model_a_id', String(100)),
        Column('model_b_id', String(100)),
        Column('traffic_split', Float, default=50.0),
        Column('start_time', DateTime),
        Column('end_time', DateTime),
        Column('created_at', DateTime, server_default='now()'),
    )
    
    # API keys table
    op.create_table(
        'api_keys',
        Column('id', Integer, primary_key=True),
        Column('key_id', String(50), unique=True, nullable=False, index=True),
        Column('key_hash', String(256), nullable=False),
        Column('name', String(200)),
        Column('role', String(50), nullable=False),
        Column('rate_limit', Integer, default=1000),
        Column('is_active', Boolean, default=True),
        Column('last_used_at', DateTime),
        Column('expires_at', DateTime),
        Column('created_at', DateTime, server_default='now()'),
        Index('idx_api_keys_role', 'role'),
    )


def downgrade():
    """Drop all tables."""
    op.drop_table('api_keys')
    op.drop_table('ab_experiments')
    op.drop_table('alert_rules')
    op.drop_table('reflections')


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()