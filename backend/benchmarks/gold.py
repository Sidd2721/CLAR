from __future__ import annotations

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any

from backend.benchmarks.providers.gold_api import fetch_gold_price_inr_per_gram

GOLD_ATTRIBUTION = "Source: gold-api.com spot price; jewellery shop prices differ."


def _to_decimal(val: Any) -> Decimal | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        return Decimal(str(val))
    except (InvalidOperation, ValueError):
        return None


def get_gold_price() -> dict[str, Any]:
    """Return the live/cached per-gram INR gold spot price with attribution."""
    res = fetch_gold_price_inr_per_gram()
    price = _to_decimal(res.get("value"))
    quantized_price = (
        price.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if price is not None and price > Decimal("0")
        else None
    )

    out: dict[str, Any] = {
        "type": "GOLD",
        "value": quantized_price,
        "unit": res.get("unit") or "INR/g",
        "source": res.get("source") or "gold-api.com",
        "source_url": res.get("source_url") or "https://api.gold-api.com/price/XAU/INR",
        "fetched_at": res.get("fetched_at"),
        "cache_state": res.get("cache_state") or "unavailable",
        "attribution": res.get("attribution") or GOLD_ATTRIBUTION,
    }
    if res.get("error"):
        out["error"] = res["error"]
    return out


def gold_benchmark(amount: Decimal | int | str | float | None = None) -> dict[str, Any]:
    """Return per-gram INR gold price, and equivalent grams if amount is provided."""
    base = get_gold_price()
    if amount is None:
        return base

    amount_dec = _to_decimal(amount)
    if amount_dec is None or amount_dec <= Decimal("0"):
        return {
            **base,
            "value": None,
            "cache_state": "unavailable",
            "error": "amount must be greater than 0",
        }

    per_gram = base.get("value")
    if per_gram is None or per_gram <= Decimal("0"):
        return {
            **base,
            "amount_inr": amount_dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
            "grams": None,
        }

    grams = (amount_dec / per_gram).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
    return {
        **base,
        "amount_inr": amount_dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        "price_per_gram_inr": per_gram,
        "grams": grams,
    }
