"""Add evaluation datasets and evaluation runs persistence tables.

Revision ID: 005
Revises: 004
Create Date: 2026-12-20
"""

from alembic import op
import sqlalchemy as sa

revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "eval_datasets",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("cases", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_eval_datasets_id", "eval_datasets", ["id"])
    op.create_index("ix_eval_datasets_name", "eval_datasets", ["name"])

    op.create_table(
        "eval_runs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("dataset_id", sa.String(length=36), nullable=True),
        sa.Column("suite_name", sa.String(length=255), nullable=False),
        sa.Column("evaluators", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("summary_scores", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("results", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("total_cases", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("passed_cases", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("pass_rate", sa.Float(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["dataset_id"], ["eval_datasets.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_eval_runs_id", "eval_runs", ["id"])
    op.create_index("ix_eval_runs_dataset_id", "eval_runs", ["dataset_id"])
    op.create_index("ix_eval_runs_suite_name", "eval_runs", ["suite_name"])


def downgrade():
    op.drop_index("ix_eval_runs_suite_name", table_name="eval_runs")
    op.drop_index("ix_eval_runs_dataset_id", table_name="eval_runs")
    op.drop_index("ix_eval_runs_id", table_name="eval_runs")
    op.drop_table("eval_runs")

    op.drop_index("ix_eval_datasets_name", table_name="eval_datasets")
    op.drop_index("ix_eval_datasets_id", table_name="eval_datasets")
    op.drop_table("eval_datasets")
