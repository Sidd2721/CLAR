"""India holidays provider via Calendarific API (7-day cache, key-safe logging)."""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from dotenv import dotenv_values

from backend.benchmarks.cache import get_or_fetch

logger = logging.getLogger(__name__)

CALENDARIFIC_BASE_URL = "https://calendarific.com/api/v2/holidays"
CALENDARIFIC_TTL_SECONDS = 7 * 24 * 3600  # 7 days


def _get_api_key() -> str | None:
    key = os.getenv("CALENDARIFIC_API_KEY")
    if key:
        return key.strip()
    env_path = Path(".env")
    if env_path.is_file():
        values = dotenv_values(env_path)
        raw = values.get("CALENDARIFIC_API_KEY")
        if raw:
            return str(raw).strip()
    return None


def _default_years() -> list[int]:
    current_year = datetime.now(timezone.utc).year
    return [current_year, current_year + 1]


def _fetch_holidays_for_years(api_key: str, years: list[int]) -> list[dict[str, Any]]:
    holidays: list[dict[str, Any]] = []
    with httpx.Client(timeout=10.0, follow_redirects=True) as client:
        for year in years:
            logger.info("Fetching India holidays from Calendarific for year %s", year)
            try:
                resp = client.get(
                    CALENDARIFIC_BASE_URL,
                    params={"api_key": api_key, "country": "IN", "year": year},
                )
                status = resp.status_code
                if status >= 400:
                    raise RuntimeError(f"Calendarific HTTP {status} for year {year}")
                data = resp.json()
            except httpx.HTTPError as exc:
                # Never include exc message/URL as httpx errors can embed query params (api_key)
                raise RuntimeError(
                    f"Calendarific request failed ({type(exc).__name__}) for year {year}"
                ) from None

            raw_list = data.get("response", {}).get("holidays", [])
            for item in raw_list:
                date_iso = (item.get("date") or {}).get("iso")
                if not date_iso:
                    continue
                holidays.append(
                    {
                        "name": item.get("name", ""),
                        "date": str(date_iso)[:10],
                        "type": item.get("type") or [],
                        "description": item.get("description", ""),
                    }
                )

    holidays.sort(key=lambda h: h["date"])
    return holidays


def fetch_india_holidays(years: list[int] | None = None) -> dict[str, Any]:
    """Return cached or fresh India holidays for current and next year."""
    target_years = sorted(set(years or _default_years()))
    cache_key = f"calendarific:IN:{'-'.join(str(y) for y in target_years)}"

    api_key = _get_api_key()
    if not api_key:
        return {
            "value": None,
            "unit": "holidays",
            "source": "calendarific.com",
            "source_url": CALENDARIFIC_BASE_URL,
            "fetched_at": None,
            "cache_state": "unavailable",
            "error": "CALENDARIFIC_API_KEY not configured",
        }

    return get_or_fetch(
        cache_key,
        CALENDARIFIC_TTL_SECONDS,
        lambda: _fetch_holidays_for_years(api_key, target_years),
        source="calendarific.com",
        source_url=CALENDARIFIC_BASE_URL,
        unit="holidays",
    )
