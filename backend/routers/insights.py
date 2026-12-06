from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.core.security import get_current_user
from backend.db.models import DecisionFeedback, DecisionLog, User
from backend.db.session import get_db
from backend.schemas.api import MonthlyInsightsResponse

router = APIRouter(prefix="/insights", tags=["Insights"])


def _parse_month_bounds(month: Optional[str]) -> tuple[str, datetime, datetime]:
    if not month:
        now = datetime.now(timezone.utc)
        month = now.strftime("%Y-%m")
    try:
        parts = month.split("-")
        if len(parts) != 2 or len(parts[0]) != 4:
            raise ValueError
        year, mon = int(parts[0]), int(parts[1])
        if not (1 <= mon <= 12):
            raise ValueError
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="month must be in YYYY-MM format with month 01-12",
        )
    start = datetime(year, mon, 1, tzinfo=timezone.utc)
    if mon == 12:
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end = datetime(year, mon + 1, 1, tzinfo=timezone.utc)
    return f"{year:04d}-{mon:02d}", start, end


@router.get("/monthly", response_model=MonthlyInsightsResponse)
def monthly_insights(
    month: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    month_label, start, end = _parse_month_bounds(month)

    rows = (
        db.query(DecisionLog)
        .filter(
            DecisionLog.user_id == current_user.id,
            DecisionLog.created_at >= start,
            DecisionLog.created_at < end,
        )
        .all()
    )

    total = len(rows)
    verdict_counts = {"ALLOW": 0, "WARN": 0, "REFLECT": 0}
    by_category: dict[str, dict[str, float | int]] = {}
    total_paise = 0

    for r in rows:
        if r.decision in verdict_counts:
            verdict_counts[r.decision] += 1
        total_paise += int(r.amount_paise)
        cat_entry = by_category.setdefault(r.category, {"count": 0, "amount": 0.0})
        cat_entry["count"] = int(cat_entry["count"]) + 1
        cat_entry["amount"] = round(float(cat_entry["amount"]) + float(r.amount_paise) / 100.0, 2)

    row_ids = [r.id for r in rows]
    pause_count = 0
    if row_ids:
        pause_count = (
            db.query(DecisionFeedback)
            .filter(
                DecisionFeedback.user_id == current_user.id,
                DecisionFeedback.decision_id.in_(row_ids),
                DecisionFeedback.outcome.in_(["skipped", "delayed"]),
            )
            .count()
        )
    pause_rate = round(pause_count / total, 4) if total > 0 else 0.0

    return MonthlyInsightsResponse(
        month=month_label,
        total=total,
        verdict_counts=verdict_counts,
        pause_rate=pause_rate,
        by_category=by_category,
        amount_total=round(float(total_paise) / 100.0, 2),
    )
