"""USD->INR FX rate provider via frankfurter.app (free, no key, 24h cache, behind feature flag)."""

from __future__ import annotations

import json
import os
from decimal import Decimal
from typing import Any

import httpx

from backend.benchmarks.cache import get_or_fetch

FRANKFURTER_URL = "https://api.frankfurter.app/latest?from=USD&to=INR"
FRANKFURTER_CACHE_KEY = "frankfurter:usd_inr"
FRANKFURTER_TTL_SECONDS = 24 * 3600  # 24 hours


def is_frankfurter_enabled() -> bool:
    return os.getenv("ENABLE_FRANKFURTER_BENCHMARK", "false").strip().lower() in (
        "1",
        "true",
        "yes",
        "on",
    )


def _fetch_usd_inr() -> Decimal:
    with httpx.Client(timeout=10.0, follow_redirects=True) as client:
        resp = client.get(FRANKFURTER_URL)
        resp.raise_for_status()
        payload = json.loads(resp.text, parse_float=Decimal)

    rates = payload.get("rates") or {}
    raw_inr = rates.get("INR")
    if raw_inr is None:
        raise ValueError("Missing INR rate in frankfurter.app response")

    rate = Decimal(str(raw_inr))
    if rate <= 0:
        raise ValueError("USD->INR rate must be positive")
    return rate


def fetch_usd_inr_rate(*, respect_flag: bool = True) -> dict[str, Any]:
    """Return cached or fresh USD->INR exchange rate."""
    if respect_flag and not is_frankfurter_enabled():
        return {
            "value": None,
            "unit": "INR/USD",
            "source": "frankfurter.app",
            "source_url": FRANKFURTER_URL,
            "fetched_at": None,
            "cache_state": "unavailable",
            "error": "ENABLE_FRANKFURTER_BENCHMARK flag is disabled",
        }

    return get_or_fetch(
        FRANKFURTER_CACHE_KEY,
        FRANKFURTER_TTL_SECONDS,
        _fetch_usd_inr,
        source="frankfurter.app",
        source_url=FRANKFURTER_URL,
        unit="INR/USD",
    )
