from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any


def _to_decimal(val: Any) -> Decimal | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        return Decimal(str(val))
    except (InvalidOperation, ValueError):
        return None


def calculate_time_cost(
    amount: Decimal | int | str | float,
    hourly_income: Decimal | int | str | float,
) -> dict[str, Any] | None:
    """Calculate work-hour cost of a purchase using Decimal arithmetic."""
    amount_dec = _to_decimal(amount)
    income_dec = _to_decimal(hourly_income)

    if (
        amount_dec is None
        or income_dec is None
        or amount_dec <= Decimal("0")
        or income_dec <= Decimal("0")
    ):
        return None

    hours = (amount_dec / income_dec).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    return {
        "hours": hours,
        "label": f"{hours} hours of your work",
        "value": hours,
        "unit": "hours",
        "source": "user-input",
        "source_url": "",
        "fetched_at": now_iso,
        "cache_state": "fresh",
    }
