"""add_profile_spend_fields

Revision ID: a1b2c3d4e5f6
Revises: 7383195bb833
Create Date: 2026-12-06 14:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, Sequence[str], None] = "7383195bb833"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add daily_spend_count and monthly_micro_spend_total_paise to profiles."""
    op.add_column(
        "profiles",
        sa.Column(
            "daily_spend_count",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
    )
    op.add_column(
        "profiles",
        sa.Column(
            "monthly_micro_spend_total_paise",
            sa.BigInteger(),
            nullable=False,
            server_default="0",
        ),
    )
    op.create_check_constraint(
        "ck_profiles_daily_spend_count_nonneg",
        "profiles",
        "daily_spend_count >= 0",
    )
    op.create_check_constraint(
        "ck_profiles_micro_spend_nonneg",
        "profiles",
        "monthly_micro_spend_total_paise >= 0",
    )


def downgrade() -> None:
    """Remove daily_spend_count and monthly_micro_spend_total_paise from profiles."""
    op.drop_constraint("ck_profiles_micro_spend_nonneg", "profiles", type_="check")
    op.drop_constraint(
        "ck_profiles_daily_spend_count_nonneg", "profiles", type_="check"
    )
    op.drop_column("profiles", "monthly_micro_spend_total_paise")
    op.drop_column("profiles", "daily_spend_count")
