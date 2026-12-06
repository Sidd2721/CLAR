from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from backend.benchmarks.festivals import festival_context


def context() -> dict[str, Any]:
    """Return current-month festival context backed by live/cached Calendarific data."""
    month = datetime.now(timezone.utc).month
    return festival_context(month=month)
