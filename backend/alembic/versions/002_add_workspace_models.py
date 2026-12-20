"""Add workspace member and invitation tables.

Enhance workspaces table with slug, owner_id, plan, settings columns.
Create workspace_members and workspace_invitations tables.

Revision ID: 002
Revises: 001
Create Date: 2026-05-22
"""

from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade():
    # Add columns to workspaces table
    op.add_column("workspaces", sa.Column("slug", sa.String(100), nullable=True))
    op.add_column("workspaces", sa.Column("owner_id", sa.String(36), nullable=True))
    op.add_column("workspaces", sa.Column("plan", sa.String(20), server_default="free"))
    op.add_column("workspaces", sa.Column("settings", sa.Text(), server_default="{}"))

    # Backfill slug from name for existing rows
    op.execute(
        "UPDATE workspaces SET slug = LOWER(REPLACE(name, ' ', '-')) WHERE slug IS NULL"
    )
    op.execute("UPDATE workspaces SET owner_id = 'migrated' WHERE owner_id IS NULL")

    # Make columns non-nullable after backfill
    op.alter_column("workspaces", "slug", nullable=False)
    op.alter_column("workspaces", "owner_id", nullable=False)

    # Add indexes
    op.create_index("idx_workspaces_slug", "workspaces", ["slug"], unique=True)
    op.create_index("idx_workspaces_owner", "workspaces", ["owner_id"])

    # Create workspace_members table
    op.create_table(
        "workspace_members",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "workspace_id",
            sa.String(36),
            sa.ForeignKey("workspaces.id"),
            nullable=False,
            index=True,
        ),
        sa.Column("user_id", sa.String(36), nullable=False, index=True),
        sa.Column("role", sa.String(20), nullable=False, server_default="viewer"),
        sa.Column("joined_at", sa.DateTime(), server_default=sa.text("now()")),
        sa.UniqueConstraint("workspace_id", "user_id", name="uq_workspace_member"),
    )

    # Create workspace_invitations table
    op.create_table(
        "workspace_invitations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "workspace_id",
            sa.String(36),
            sa.ForeignKey("workspaces.id"),
            nullable=False,
            index=True,
        ),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="viewer"),
        sa.Column("token", sa.String(64), unique=True, nullable=False, index=True),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("created_by", sa.String(36), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()")),
    )


def downgrade():
    op.drop_table("workspace_invitations")
    op.drop_table("workspace_members")
    op.drop_index("idx_workspaces_owner", table_name="workspaces")
    op.drop_index("idx_workspaces_slug", table_name="workspaces")
    op.drop_column("workspaces", "settings")
    op.drop_column("workspaces", "plan")
    op.drop_column("workspaces", "owner_id")
    op.drop_column("workspaces", "slug")
