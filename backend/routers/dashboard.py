from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.core.security import get_current_user
from backend.db.models import DecisionFeedback, DecisionLog, Goal, User
from backend.db.session import get_db
from backend.schemas.api import DashboardSummaryResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_decisions = (
        db.query(func.count(DecisionLog.id))
        .filter(DecisionLog.user_id == current_user.id)
        .scalar()
        or 0
    )
    total_paise = (
        db.query(func.coalesce(func.sum(DecisionLog.amount_paise), 0))
        .filter(DecisionLog.user_id == current_user.id)
        .scalar()
        or 0
    )

    verdict_rows = (
        db.query(DecisionLog.decision, func.count(DecisionLog.id))
        .filter(DecisionLog.user_id == current_user.id)
        .group_by(DecisionLog.decision)
        .all()
    )
    verdict_counts = {"ALLOW": 0, "WARN": 0, "REFLECT": 0}
    for v, cnt in verdict_rows:
        if v in verdict_counts:
            verdict_counts[v] = int(cnt)

    outcome_rows = (
        db.query(DecisionFeedback.outcome, func.count(DecisionFeedback.id))
        .filter(DecisionFeedback.user_id == current_user.id)
        .group_by(DecisionFeedback.outcome)
        .all()
    )
    outcome_counts = {o: int(c) for o, c in outcome_rows}
    skipped = outcome_counts.get("skipped", 0)
    delayed = outcome_counts.get("delayed", 0)
    pause_count = skipped + delayed
    pause_rate = round(pause_count / total_decisions, 4) if total_decisions > 0 else 0.0

    active_goals = (
        db.query(func.count(Goal.id))
        .filter(Goal.user_id == current_user.id, Goal.is_active.is_(True))
        .scalar()
        or 0
    )

    return DashboardSummaryResponse(
        total=int(total_decisions),
        total_decisions=int(total_decisions),
        evaluated_amount=round(float(total_paise) / 100.0, 2),
        skipped=skipped,
        delayed=delayed,
        pause_count=pause_count,
        pause_rate=pause_rate,
        active_goals=int(active_goals),
        ALLOW=verdict_counts["ALLOW"],
        WARN=verdict_counts["WARN"],
        REFLECT=verdict_counts["REFLECT"],
    )
