"""Mutual fund NAV provider via mfapi.in (free, no key, 24h cache, behind feature flag)."""

from __future__ import annotations

import json
import os
from decimal import Decimal
from typing import Any

import httpx

from backend.benchmarks.cache import get_or_fetch

MFAPI_BASE_URL = "https://api.mfapi.in/mf"
MFAPI_TTL_SECONDS = 24 * 3600  # 24 hours
DEFAULT_SCHEME_CODE = "119551"


def is_mfapi_enabled() -> bool:
    return os.getenv("ENABLE_MFAPI_BENCHMARK", "false").strip().lower() in (
        "1",
        "true",
        "yes",
        "on",
    )


def _fetch_nav(scheme_code: str) -> Decimal:
    url = f"{MFAPI_BASE_URL}/{scheme_code}"
    with httpx.Client(timeout=10.0, follow_redirects=True) as client:
        resp = client.get(url)
        resp.raise_for_status()
        payload = json.loads(resp.text, parse_float=Decimal)

    rows = payload.get("data") or []
    if not rows:
        raise ValueError(f"No NAV data returned for scheme {scheme_code}")

    raw_nav = rows[0].get("nav")
    if raw_nav is None:
        raise ValueError(f"Missing NAV value for scheme {scheme_code}")

    nav = Decimal(str(raw_nav))
    if nav <= 0:
        raise ValueError("NAV must be positive")
    return nav


def fetch_mf_nav(
    scheme_code: str = DEFAULT_SCHEME_CODE,
    *,
    respect_flag: bool = True,
) -> dict[str, Any]:
    """Return cached or fresh mutual fund NAV in INR/unit."""
    source_url = f"{MFAPI_BASE_URL}/{scheme_code}"
    if respect_flag and not is_mfapi_enabled():
        return {
            "value": None,
            "unit": "INR/unit",
            "source": "mfapi.in",
            "source_url": source_url,
            "fetched_at": None,
            "cache_state": "unavailable",
            "error": "ENABLE_MFAPI_BENCHMARK flag is disabled",
        }

    return get_or_fetch(
        f"mfapi:nav:{scheme_code}",
        MFAPI_TTL_SECONDS,
        lambda: _fetch_nav(scheme_code),
        source="mfapi.in",
        source_url=source_url,
        unit="INR/unit",
        extra={"scheme_code": scheme_code},
    )
