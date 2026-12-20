"""Add schema-agnostic, time-partitioned prediction_events table with RLS.

Revision ID: 006
Revises: 005
Create Date: 2026-12-20
"""

from alembic import op

revision = "006"
down_revision = "005"
branch_labels = None
depends_on = None


def upgrade():
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS prediction_events (
            id BIGSERIAL,
            tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
            event_id VARCHAR(128) NOT NULL,
            model_id VARCHAR(255) NOT NULL,
            features JSONB NOT NULL DEFAULT '{}'::jsonb,
            prediction JSONB,
            actual JSONB,
            latency_ms DOUBLE PRECISION,
            metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (id, created_at),
            CONSTRAINT uq_prediction_events_idempotency UNIQUE (tenant_id, event_id, created_at)
        ) PARTITION BY RANGE (created_at);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS prediction_events_default
        PARTITION OF prediction_events DEFAULT;
        """
    )

    op.execute(
        """
        CREATE INDEX IF NOT EXISTS ix_prediction_events_tenant_model_time
        ON prediction_events (tenant_id, model_id, created_at DESC);
        """
    )

    op.execute("ALTER TABLE prediction_events ENABLE ROW LEVEL SECURITY;")
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_policies
                WHERE tablename = 'prediction_events'
                  AND policyname = 'prediction_events_tenant_isolation'
            ) THEN
                CREATE POLICY prediction_events_tenant_isolation ON prediction_events
                USING (
                    current_setting('app.bypass_rls', true) = 'on'
                    OR tenant_id = current_setting('app.current_tenant', true)
                )
                WITH CHECK (
                    current_setting('app.bypass_rls', true) = 'on'
                    OR tenant_id = current_setting('app.current_tenant', true)
                );
            END IF;
        END
        $$;
        """
    )


def downgrade():
    op.execute("DROP TABLE IF EXISTS prediction_events CASCADE;")
