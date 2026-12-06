from __future__ import annotations

import json
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path
from typing import Any

_FD_RATES_PATH = Path(__file__).resolve().parent / "fd_rates.json"


def _to_decimal(val: Any) -> Decimal | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        return Decimal(str(val))
    except (InvalidOperation, ValueError):
        return None


def load_fd_rate_config() -> dict[str, Any]:
    """Load the local FD reference rate configuration without faking missing values."""
    if not _FD_RATES_PATH.exists():
        return {
            "annual_rate_percent": None,
            "compounding": "quarterly",
            "source": "fd_rates.json",
            "source_url": "",
            "verified_at": None,
            "note": "reference rate not verified",
        }
    try:
        with _FD_RATES_PATH.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        if isinstance(data, dict):
            return data
    except (OSError, json.JSONDecodeError):
        pass
    return {
        "annual_rate_percent": None,
        "compounding": "quarterly",
        "source": "fd_rates.json",
        "source_url": "",
        "verified_at": None,
        "note": "reference rate not verified",
    }


def fd_benchmark(
    amount: Decimal | int | str | float | None = None,
    years: int = 1,
) -> dict[str, Any]:
    """Compute an FD maturity illustration using quarterly compounding, or report unverified."""
    cfg = load_fd_rate_config()
    rate = _to_decimal(cfg.get("annual_rate_percent"))
    source = str(cfg.get("source") or "fd_rates.json")
    source_url = str(cfg.get("source_url") or "")
    verified_at = cfg.get("verified_at")

    if rate is None or rate <= Decimal("0"):
        return {
            "type": "FD",
            "value": None,
            "unit": "INR" if amount is not None else "% p.a.",
            "source": source,
            "source_url": source_url,
            "fetched_at": verified_at,
            "cache_state": "unavailable",
            "annual_rate_percent": None,
            "compounding": "quarterly",
            "illustration": False,
            "note": "reference rate not verified",
        }

    if amount is None:
        return {
            "type": "FD",
            "value": rate.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
            "unit": "% p.a.",
            "source": source,
            "source_url": source_url,
            "fetched_at": verified_at,
            "cache_state": "cached",
            "annual_rate_percent": rate.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
            "compounding": "quarterly",
            "illustration": True,
            "note": (
                f"Illustration only: {rate}% p.a. reference rate with quarterly compounding; "
                "actual bank FD terms may differ."
            ),
        }

    principal = _to_decimal(amount)
    if principal is None or principal <= Decimal("0"):
        return {
            "type": "FD",
            "value": None,
            "unit": "INR",
            "source": source,
            "source_url": source_url,
            "fetched_at": verified_at,
            "cache_state": "unavailable",
            "illustration": False,
            "note": "amount must be greater than 0",
        }

    tenure_years = max(1, int(years))
    quarters = tenure_years * 4
    quarterly_rate = (rate / Decimal("100")) / Decimal("4")
    maturity = (principal * ((Decimal("1") + quarterly_rate) ** quarters)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    interest = (maturity - principal).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return {
        "type": "FD",
        "value": maturity,
        "unit": "INR",
        "source": source,
        "source_url": source_url,
        "fetched_at": verified_at,
        "cache_state": "cached",
        "principal": principal.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        "annual_rate_percent": rate.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        "years": tenure_years,
        "compounding": "quarterly",
        "interest_earned": interest,
        "illustration": True,
        "note": (
            f"Illustration only: quarterly compounding at {rate}% p.a. for "
            f"{tenure_years} year(s); actual bank FD terms may differ."
        ),
    }
