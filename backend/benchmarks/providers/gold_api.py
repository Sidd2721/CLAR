"""Gold spot price provider (gold-api.com XAU/INR -> INR per gram)."""

from __future__ import annotations

import json
import os
from decimal import Decimal, ROUND_HALF_UP
from typing import Any

import httpx

from backend.benchmarks.cache import get_or_fetch

DEFAULT_GOLD_API_URL = "https://api.gold-api.com/price/XAU/INR"
GOLD_CACHE_KEY = "gold:xau_inr_gram"
GOLD_TTL_SECONDS = 3600  # 1 hour
TROY_OUNCE_TO_GRAMS = Decimal("31.1034768")
GOLD_ATTRIBUTION = "Source: gold-api.com spot price; jewellery shop prices differ."


def _get_gold_url() -> str:
    return os.getenv("GOLD_API_URL", DEFAULT_GOLD_API_URL)


def _fetch_gold_per_gram(url: str) -> Decimal:
    with httpx.Client(timeout=10.0, follow_redirects=True) as client:
        resp = client.get(url)
        resp.raise_for_status()
        payload = json.loads(resp.text, parse_float=Decimal)

    currency = payload.get("currency")
    if currency != "INR":
        raise ValueError(f"Expected currency INR, got {currency!r}")

    raw_price = payload.get("price")
    if raw_price is None:
        raise ValueError("Missing price in gold-api.com response")

    price_per_oz = Decimal(str(raw_price))
    if price_per_oz <= 0:
        raise ValueError("Gold price must be positive")

    price_per_gram = (price_per_oz / TROY_OUNCE_TO_GRAMS).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    return price_per_gram


def fetch_gold_price_inr_per_gram() -> dict[str, Any]:
    """Return cached or fresh gold spot price in INR per gram."""
    url = _get_gold_url()
    return get_or_fetch(
        GOLD_CACHE_KEY,
        GOLD_TTL_SECONDS,
        lambda: _fetch_gold_per_gram(url),
        source="gold-api.com",
        source_url=url,
        unit="INR/g",
        extra={"attribution": GOLD_ATTRIBUTION},
    )
