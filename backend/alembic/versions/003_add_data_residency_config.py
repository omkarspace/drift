"""add data_residency_configs table

Revision ID: 003
Revises: 002
Create Date: 2026-05-24
"""

from alembic import op
import sqlalchemy as sa

revision = "003"
down_revision = "002"


def upgrade():
    op.create_table(
        "data_residency_configs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("workspace_id", sa.Integer(), nullable=False),
        sa.Column(
            "preferred_region",
            sa.String(50),
            nullable=False,
            server_default="us-east-1",
        ),
        sa.Column("compliance_standard", sa.String(50), nullable=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(), onupdate=sa.text("now()")),
        sa.ForeignKeyConstraint(
            ["workspace_id"], ["workspaces.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("workspace_id"),
    )


def downgrade():
    op.drop_table("data_residency_configs")
