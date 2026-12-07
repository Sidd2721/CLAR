"""add_decision_planned_date

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-12-07 15:22:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b2c3d4e5f6a7"
down_revision: Union[str, Sequence[str], None] = "a1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add nullable planned_date column to decision_logs."""
    op.add_column(
        "decision_logs",
        sa.Column("planned_date", sa.Date(), nullable=True),
    )


def downgrade() -> None:
    """Remove planned_date column from decision_logs."""
    op.drop_column("decision_logs", "planned_date")
