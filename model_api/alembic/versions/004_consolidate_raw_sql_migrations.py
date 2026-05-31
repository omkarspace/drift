"""Consolidate raw SQL migrations into Alembic.

Creates tables previously managed by raw SQL scripts:
- Missing SQLAlchemy model tables from app/db/models.py
- LLM monitoring tables from postgres/migrations/002-multi-model-llm.sql
- Integration tables from db/migrations/versions/add_integration_tables.py
- Drift history from app/models/database.py

Revision ID: 004
Revises: 003
Create Date: 2026-05-31
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "004"
down_revision = "003"
branch_labels = None
depends_on = None


def upgrade():
    # =========================================
    # Tables from app/db/models.py
    # =========================================

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("username", sa.String(50), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(255)),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("is_admin", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("last_login", sa.DateTime()),
        sa.Column("tenant_id", sa.String(36), nullable=False),
        sa.Column("supabase_id", sa.String(255)),
        sa.Column("deleted_at", sa.DateTime()),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_users_username", "users", ["username"], unique=True)
    op.create_index("idx_users_email", "users", ["email"], unique=True)

    op.create_table(
        "model_versions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("version", sa.String(50), nullable=False),
        sa.Column("model_type", sa.String(100), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("accuracy", sa.Float()),
        sa.Column("precision", sa.Float()),
        sa.Column("recall", sa.Float()),
        sa.Column("f1_score", sa.Float()),
        sa.Column("training_date", sa.DateTime()),
        sa.Column("deployment_date", sa.DateTime()),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("is_production", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("artifact_path", sa.String(500)),
        sa.Column("checksum", sa.String(64)),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "idx_model_versions_version", "model_versions", ["version"], unique=True
    )

    op.create_table(
        "monitoring_metrics",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("metric_name", sa.String(100), nullable=False),
        sa.Column("metric_type", sa.String(50), nullable=False),
        sa.Column("value", sa.Float(), nullable=False),
        sa.Column("labels", sa.String(500)),
        sa.Column("timestamp", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "idx_metrics_name_time", "monitoring_metrics", ["metric_name", "timestamp"]
    )

    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("alert_name", sa.String(100), nullable=False),
        sa.Column("severity", sa.String(20), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("metric_name", sa.String(100)),
        sa.Column("metric_value", sa.Float()),
        sa.Column("threshold", sa.Float()),
        sa.Column("status", sa.String(20), server_default="firing"),
        sa.Column("fired_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("acknowledged_at", sa.DateTime()),
        sa.Column("resolved_at", sa.DateTime()),
        sa.Column("notified_channels", sa.String(255)),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_alerts_name", "alerts", ["alert_name"])
    op.create_index("idx_alerts_status", "alerts", ["status"])

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("api_key_id", sa.Integer()),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("resource", sa.String(100), nullable=False),
        sa.Column("resource_id", sa.String(100)),
        sa.Column("method", sa.String(10)),
        sa.Column("path", sa.String(500)),
        sa.Column("ip_address", sa.String(45)),
        sa.Column("user_agent", sa.String(500)),
        sa.Column("status_code", sa.Integer()),
        sa.Column("error_message", sa.Text()),
        sa.Column("timestamp", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_audit_user_time", "audit_logs", ["user_id", "timestamp"])
    op.create_index("idx_audit_action_time", "audit_logs", ["action", "timestamp"])

    op.create_table(
        "ab_reflections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "experiment_id",
            sa.Integer(),
            sa.ForeignKey("ab_experiments.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("model_version", sa.String(50), nullable=False),
        sa.Column("prediction", sa.Integer()),
        sa.Column("actual", sa.Integer()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_ab_reflections_exp", "ab_reflections", ["experiment_id"])
    op.create_index("idx_ab_reflections_model", "ab_reflections", ["model_version"])

    op.create_table(
        "slice_metrics",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slice_name", sa.String(100), nullable=False),
        sa.Column("slice_value", sa.String(100), nullable=False),
        sa.Column("model_version", sa.String(50), nullable=False),
        sa.Column(
            "sample_size", sa.Integer(), nullable=False, server_default=sa.text("0")
        ),
        sa.Column("predictions_count", sa.Integer(), server_default=sa.text("0")),
        sa.Column("accuracy", sa.Float()),
        sa.Column("precision", sa.Float()),
        sa.Column("recall", sa.Float()),
        sa.Column("f1", sa.Float()),
        sa.Column("true_positives", sa.Integer(), server_default=sa.text("0")),
        sa.Column("false_positives", sa.Integer(), server_default=sa.text("0")),
        sa.Column("true_negatives", sa.Integer(), server_default=sa.text("0")),
        sa.Column("false_negatives", sa.Integer(), server_default=sa.text("0")),
        sa.Column("slice_drift_score", sa.Float()),
        sa.Column("calculated_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("window_start", sa.DateTime(), nullable=False),
        sa.Column("window_end", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "slice_name",
            "slice_value",
            "model_version",
            "window_start",
            name="uq_slice_metric_per_window",
        ),
    )
    op.create_index(
        "idx_slice_model_time",
        "slice_metrics",
        ["slice_name", "model_version", "calculated_at"],
    )

    op.create_table(
        "online_reflection_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("detector_type", sa.String(50), nullable=False),
        sa.Column("event_type", sa.String(20), nullable=False),
        sa.Column("detection_value", sa.Float()),
        sa.Column("model_version", sa.String(50)),
        sa.Column("window_size", sa.Integer()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "idx_reflection_event_time",
        "online_reflection_events",
        ["detector_type", "created_at"],
    )

    # =========================================
    # Tables from postgres/migrations/002-multi-model-llm.sql
    # =========================================

    op.execute("""
        CREATE TABLE llm_logs (
            id BIGSERIAL,
            model_id VARCHAR(255) NOT NULL,
            provider VARCHAR(100),
            prompt_hash VARCHAR(64),
            response_hash VARCHAR(64),
            prompt_tokens INT,
            completion_tokens INT,
            latency_ms FLOAT,
            cost_usd NUMERIC(10, 6),
            session_id VARCHAR(255),
            user_feedback VARCHAR(20),
            flagged BOOLEAN DEFAULT false,
            metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            PRIMARY KEY (id, created_at)
        ) PARTITION BY RANGE (created_at)
    """)
    op.execute(
        "CREATE TABLE IF NOT EXISTS llm_logs_default PARTITION OF llm_logs DEFAULT"
    )
    op.create_index("idx_llm_logs_model_id", "llm_logs", ["model_id", "created_at"])

    op.create_table(
        "model_reference_data",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("model_id", sa.String(255), nullable=False),
        sa.Column("file_path", sa.String(1000)),
        sa.Column("schema", postgresql.JSONB()),
        sa.Column("row_count", sa.Integer()),
        sa.Column("uploaded_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("uploaded_by", sa.String(255)),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("model_id"),
    )

    op.create_table(
        "model_health_scores",
        sa.Column("model_id", sa.String(255), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("breakdown", postgresql.JSONB()),
        sa.Column("trend", sa.String(20)),
        sa.Column("computed_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("model_id"),
    )

    op.create_table(
        "recommendations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("model_id", sa.String(255), nullable=False),
        sa.Column("priority", sa.String(20), nullable=False),
        sa.Column("category", sa.String(50), nullable=False),
        sa.Column("title", sa.String(500), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("evidence", postgresql.JSONB()),
        sa.Column("action_items", postgresql.JSONB()),
        sa.Column("estimated_impact", sa.String(200)),
        sa.Column("dismissed", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "idx_recommendations_model_priority",
        "recommendations",
        ["model_id", "priority", "created_at"],
    )

    # =========================================
    # Tables from db/migrations/versions/add_integration_tables.py
    # =========================================

    op.create_table(
        "webhooks",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("url", sa.String(), nullable=False),
        sa.Column("events", postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column("secret", sa.String()),
        sa.Column("enabled", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("workspace_id", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("last_triggered_at", sa.DateTime()),
        sa.Column("failure_count", sa.Integer(), server_default=sa.text("0")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_webhooks_workspace_id", "webhooks", ["workspace_id"])

    op.create_table(
        "notifications",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("type", sa.String(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("severity", sa.String(), nullable=False),
        sa.Column("model_id", sa.String()),
        sa.Column("workspace_id", sa.String(), nullable=False),
        sa.Column("read", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("action_url", sa.String()),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_notifications_workspace_id", "notifications", ["workspace_id"])
    op.create_index("ix_notifications_read", "notifications", ["read"])

    op.create_table(
        "notification_preferences",
        sa.Column("workspace_id", sa.String(), nullable=False),
        sa.Column("email_enabled", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("slack_enabled", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("in_app_enabled", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("digest_frequency", sa.String(), server_default="realtime"),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("workspace_id"),
    )

    # =========================================
    # Table from app/models/database.py
    # =========================================

    op.create_table(
        "drift_history",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("model_id", sa.String(), nullable=False),
        sa.Column("score", sa.Float(), nullable=False),
        sa.Column("status", sa.String(20)),
        sa.Column("components", postgresql.JSON()),
        sa.Column("checked_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("workspace_id", sa.String(), server_default="default"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_model_checked", "drift_history", ["model_id", "checked_at"])

    # =========================================
    # Add workspace_id to existing reflections table
    # =========================================
    op.add_column("reflections", sa.Column("workspace_id", sa.String(36)))


def downgrade():
    op.drop_column("reflections", "workspace_id")
    op.drop_table("drift_history")
    op.drop_table("notification_preferences")
    op.drop_table("notifications")
    op.drop_table("webhooks")
    op.execute("DROP TABLE IF EXISTS llm_logs CASCADE")
    op.drop_table("recommendations")
    op.drop_table("model_health_scores")
    op.drop_table("model_reference_data")
    op.drop_table("online_reflection_events")
    op.drop_table("slice_metrics")
    op.drop_table("ab_reflections")
    op.drop_table("audit_logs")
    op.drop_table("alerts")
    op.drop_table("monitoring_metrics")
    op.drop_table("model_versions")
    op.drop_index("idx_users_email", table_name="users")
    op.drop_index("idx_users_username", table_name="users")
    op.drop_table("users")
