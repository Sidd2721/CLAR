from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from backend.benchmarks.providers.calendarific import fetch_india_holidays


def _parse_holiday_ym(date_str: Any) -> tuple[int | None, int | None]:
    if not isinstance(date_str, str) or len(date_str) < 7:
        return None, None
    try:
        parts = date_str[:10].split("-")
        return int(parts[0]), int(parts[1])
    except (ValueError, IndexError):
        return None, None


def get_festivals_benchmark(
    year: int | None = None,
    month: int | None = None,
) -> dict[str, Any]:
    """Fetch India holidays for this year and next year via Calendarific + 7d cache."""
    now = datetime.now(timezone.utc)
    years = [now.year, now.year + 1] if year is None else [year]
    res = fetch_india_holidays(years=years)

    raw_holidays = res.get("value")
    holidays: list[dict[str, Any]] | None = None
    if isinstance(raw_holidays, list):
        holidays = []
        for item in raw_holidays:
            if not isinstance(item, dict):
                continue
            hy, hm = _parse_holiday_ym(item.get("date"))
            if year is not None and hy != year:
                continue
            if month is not None and hm != month:
                continue
            holidays.append(item)

    out: dict[str, Any] = {
        "value": holidays,
        "unit": res.get("unit") or "holidays",
        "source": res.get("source") or "calendarific.com",
        "source_url": res.get("source_url") or "https://calendarific.com/api/v2/holidays",
        "fetched_at": res.get("fetched_at"),
        "cache_state": res.get("cache_state") or "unavailable",
    }
    if res.get("error"):
        out["error"] = res["error"]
    return out


def festival_context(month: int | None = None) -> dict[str, Any]:
    """Return festival context for the given month using real Calendarific holidays."""
    target_month = month if month is not None else datetime.now(timezone.utc).month
    res = get_festivals_benchmark(month=target_month)
    holidays = res.get("value")

    if res["cache_state"] == "unavailable" or not isinstance(holidays, list):
        return {
            **res,
            "festival": None,
            "holidays": [],
            "note": res.get("error") or "Holiday data unavailable",
        }

    first_name = holidays[0].get("name") if holidays else None
    note = (
        f"Upcoming/current month holidays: {', '.join(h.get('name', '') for h in holidays[:3] if h.get('name'))}"
        if holidays
        else "No major holidays listed for this month"
    )
    return {
        **res,
        "festival": first_name,
        "holidays": holidays,
        "note": note,
    }
