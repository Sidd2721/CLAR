from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status

IST = timezone(timedelta(hours=5, minutes=30))


def today_ist() -> date:
    """Return today's calendar date in IST (Asia/Kolkata, UTC+05:30)."""
    return datetime.now(IST).date()


def ist_day_bounds(d: date) -> tuple[datetime, datetime]:
    """Return (start_utc, end_utc_exclusive) for an IST calendar day."""
    start_ist = datetime(d.year, d.month, d.day, 0, 0, 0, tzinfo=IST)
    end_ist = start_ist + timedelta(days=1)
    return start_ist.astimezone(timezone.utc), end_ist.astimezone(timezone.utc)


def parse_iso_date(raw: str, field_name: str = "date") -> date:
    """Parse a strict YYYY-MM-DD string or raise 422."""
    if not isinstance(raw, str):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid {field_name} format (YYYY-MM-DD).",
        )
    text = raw.strip()
    if len(text) != 10:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid {field_name} format (YYYY-MM-DD).",
        )
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid {field_name} format (YYYY-MM-DD).",
        )


def validate_planned_date(d: Optional[date]) -> Optional[date]:
    """Validate planned_date is between today (IST) and today + 365 days."""
    if d is None:
        return None
    today = today_ist()
    if d < today or d > today + timedelta(days=365):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Pick a date from today up to one year ahead.",
        )
    return d


def validate_target_date(d: Optional[date]) -> Optional[date]:
    """Validate goal target_date is not in the past (IST)."""
    if d is None:
        return None
    if d < today_ist():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target date cannot be in the past.",
        )
    return d


def resolve_date_range_utc(
    date_from: Optional[str],
    date_to: Optional[str],
    *,
    month_given: bool = False,
) -> Optional[tuple[datetime, datetime, date, date]]:
    """
    Parse and validate optional date_from / date_to (inclusive IST days).
    Raises 422 on conflict with month, partial range, bad format, or reversed range.
    """
    has_from = date_from is not None and date_from.strip() != ""
    has_to = date_to is not None and date_to.strip() != ""

    if (has_from or has_to) and month_given:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Use either a month or a date range.",
        )

    if not has_from and not has_to:
        return None

    if not has_from or not has_to:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide both date_from and date_to (YYYY-MM-DD).",
        )

    d_from = parse_iso_date(date_from, "date_from")  # type: ignore[arg-type]
    d_to = parse_iso_date(date_to, "date_to")  # type: ignore[arg-type]
    if d_from > d_to:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="date_from must be on or before date_to.",
        )

    start_utc, _ = ist_day_bounds(d_from)
    _, end_utc = ist_day_bounds(d_to)
    return start_utc, end_utc, d_from, d_to
