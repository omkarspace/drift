"""Initial database migration for Darpan.

Revision ID: 001
Revises: None
"""

from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    """Create initial tables."""
    op.create_table(
        "reflections",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("reflection_uuid", sa.String(length=36), unique=True, nullable=False),
        sa.Column("model_id", sa.String(length=100), nullable=False),
        sa.Column("input_data", sa.Text()),
        sa.Column("output_data", sa.Text()),
        sa.Column("reflection_score", sa.Float()),
        sa.Column("mirror_differential", sa.Float()),
        sa.Column("prediction", sa.String(length=50)),
        sa.Column("actual", sa.String(length=50)),
        sa.Column("feedback_timestamp", sa.DateTime()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
    )
    op.create_index("ix_reflections_reflection_uuid", "reflections", ["reflection_uuid"], unique=True)
    op.create_index("ix_reflections_model_id", "reflections", ["model_id"])
    op.create_index("idx_reflections_model_created", "reflections", ["model_id", "created_at"])

    op.create_table(
        "alert_rules",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("metric", sa.String(length=100), nullable=False),
        sa.Column("threshold", sa.Float(), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("created_by", sa.String(length=100)),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime()),
    )

    op.create_table(
        "ab_experiments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("status", sa.String(length=20), server_default="draft"),
        sa.Column("model_a_id", sa.String(length=100)),
        sa.Column("model_b_id", sa.String(length=100)),
        sa.Column("traffic_split", sa.Float(), server_default="50.0"),
        sa.Column("start_time", sa.DateTime()),
        sa.Column("end_time", sa.DateTime()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
    )

    op.create_table(
        "api_keys",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("key_id", sa.String(length=50), unique=True, nullable=False),
        sa.Column("key_hash", sa.String(length=256), nullable=False),
        sa.Column("name", sa.String(length=200)),
        sa.Column("role", sa.String(length=50), nullable=False),
        sa.Column("rate_limit", sa.Integer(), server_default="1000"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("last_used_at", sa.DateTime()),
        sa.Column("expires_at", sa.DateTime()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
    )
    op.create_index("ix_api_keys_key_id", "api_keys", ["key_id"], unique=True)
    op.create_index("idx_api_keys_role", "api_keys", ["role"])


def downgrade():
    """Drop all tables."""
    op.drop_index("idx_api_keys_role", table_name="api_keys")
    op.drop_index("ix_api_keys_key_id", table_name="api_keys")
    op.drop_table("api_keys")
    op.drop_table("ab_experiments")
    op.drop_table("alert_rules")
    op.drop_index("idx_reflections_model_created", table_name="reflections")
    op.drop_index("ix_reflections_model_id", table_name="reflections")
    op.drop_index("ix_reflections_reflection_uuid", table_name="reflections")
    op.drop_table("reflections")
