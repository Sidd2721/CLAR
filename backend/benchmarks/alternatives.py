from __future__ import annotations

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any

from backend.benchmarks.fd import fd_benchmark
from backend.benchmarks.gold import GOLD_ATTRIBUTION, gold_benchmark
from backend.benchmarks.providers.frankfurter import (
    fetch_usd_inr_rate,
    is_frankfurter_enabled,
)
from backend.benchmarks.providers.mfapi import fetch_mf_nav, is_mfapi_enabled


def _to_decimal(val: Any) -> Decimal | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        return Decimal(str(val))
    except (InvalidOperation, ValueError):
        return None


def alternatives(
    amount: Decimal | int | str | float,
    years: int = 1,
    *,
    scheme_code: str = "119551",
) -> dict[str, Any]:
    """Compare a purchase amount against live gold grams, FD illustration, and optional flagged benchmarks."""
    amount_dec = _to_decimal(amount)
    if amount_dec is None or amount_dec <= Decimal("0"):
        return {
            "amount_inr": None,
            "error": "amount must be greater than 0",
        }

    quantized_amount = amount_dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    # 1. Gold equivalent in grams
    gold_res = gold_benchmark(quantized_amount)
    gold_entry: dict[str, Any] = {
        "value": gold_res.get("grams"),
        "unit": "g",
        "price_per_gram_inr": gold_res.get("price_per_gram_inr"),
        "source": gold_res.get("source") or "gold-api.com",
        "source_url": gold_res.get("source_url") or "https://api.gold-api.com/price/XAU/INR",
        "fetched_at": gold_res.get("fetched_at"),
        "cache_state": gold_res.get("cache_state") or "unavailable",
        "attribution": gold_res.get("attribution") or GOLD_ATTRIBUTION,
    }
    if gold_res.get("error"):
        gold_entry["error"] = gold_res["error"]

    # 2. FD maturity illustration (or reference rate not verified)
    fd_res = fd_benchmark(quantized_amount, years=years)
    fd_entry: dict[str, Any] = {
        "value": fd_res.get("value"),
        "unit": fd_res.get("unit") or "INR",
        "source": fd_res.get("source") or "fd_rates.json",
        "source_url": fd_res.get("source_url") or "",
        "fetched_at": fd_res.get("fetched_at"),
        "cache_state": fd_res.get("cache_state") or "unavailable",
        "annual_rate_percent": fd_res.get("annual_rate_percent"),
        "years": years,
        "compounding": fd_res.get("compounding") or "quarterly",
        "illustration": bool(fd_res.get("illustration", False)),
        "note": fd_res.get("note") or "reference rate not verified",
    }

    result: dict[str, Any] = {
        "amount_inr": quantized_amount,
        "gold": gold_entry,
        "fd": fd_entry,
    }

    # 3. Optional flagged mutual fund NAV (mfapi.in)
    if is_mfapi_enabled():
        mf_res = fetch_mf_nav(scheme_code=scheme_code, respect_flag=True)
        nav = _to_decimal(mf_res.get("value"))
        units = (
            (quantized_amount / nav).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
            if nav is not None and nav > Decimal("0")
            else None
        )
        mf_entry: dict[str, Any] = {
            "value": units,
            "unit": "units",
            "nav_inr": nav.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP) if nav is not None else None,
            "scheme_code": scheme_code,
            "source": mf_res.get("source") or "mfapi.in",
            "source_url": mf_res.get("source_url") or f"https://api.mfapi.in/mf/{scheme_code}/latest",
            "fetched_at": mf_res.get("fetched_at"),
            "cache_state": mf_res.get("cache_state") or "unavailable",
        }
        if mf_res.get("error"):
            mf_entry["error"] = mf_res["error"]
        result["mutual_fund"] = mf_entry

    # 4. Optional flagged USD->INR (frankfurter.app)
    if is_frankfurter_enabled():
        fx_res = fetch_usd_inr_rate(respect_flag=True)
        rate = _to_decimal(fx_res.get("value"))
        usd_val = (
            (quantized_amount / rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            if rate is not None and rate > Decimal("0")
            else None
        )
        fx_entry: dict[str, Any] = {
            "value": usd_val,
            "unit": "USD",
            "rate_inr_per_usd": rate.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP) if rate is not None else None,
            "source": fx_res.get("source") or "frankfurter.app",
            "source_url": fx_res.get("source_url") or "https://api.frankfurter.app/latest?from=USD&to=INR",
            "fetched_at": fx_res.get("fetched_at"),
            "cache_state": fx_res.get("cache_state") or "unavailable",
        }
        if fx_res.get("error"):
            fx_entry["error"] = fx_res["error"]
        result["usd"] = fx_entry

    return result
