from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.dates import validate_planned_date
from backend.core.security import get_current_user
from backend.db.models import DecisionLog, Goal, Profile, User
from backend.db.session import get_db
from backend.reasoning.engine import (
    ALL_CATEGORIES,
    EngineContext,
    classify,
)
from backend.schemas.api import (
    GuestSimulateRequest,
    SimulateRequest,
    SimulateResponse,
)

router = APIRouter(tags=["Simulate"])


def _format_engine_result(result: Any, decision_id: str | None) -> SimulateResponse:
    alternatives: Dict[str, Any] = dict(result.alternatives)
    gold = dict(alternatives.get("gold", {}))
    gold.setdefault("source", "illustrative (default ₹10,000/g)")
    gold.setdefault("freshness", "illustrative")
    alternatives["gold"] = gold

    fd = dict(alternatives.get("fd", {}))
    fd.setdefault("source", "illustrative (6.5% p.a. quarterly)")
    fd.setdefault("freshness", "illustrative")
    alternatives["fd"] = fd

    return SimulateResponse(
        decision_id=decision_id,
        verdict=result.verdict,
        score=float(result.score),
        sentence=result.sentence,
        reasons=[r.sentence for r in result.reasons],
        awareness=result.awareness,
        alignment=result.alignment,
        alternatives=alternatives,
    )


@router.post("/simulate", response_model=SimulateResponse)
def simulate_spend(
    payload: SimulateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    planned_date = validate_planned_date(payload.planned_date)
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    active_goal = (
        db.query(Goal)
        .filter(Goal.user_id == current_user.id, Goal.is_active.is_(True))
        .first()
    )

    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    recent_similar = (
        db.query(DecisionLog)
        .filter(
            DecisionLog.user_id == current_user.id,
            DecisionLog.category == payload.category,
            DecisionLog.created_at >= cutoff,
        )
        .all()
    )
    similar_count_30d = len(recent_similar)
    similar_last_30d = sum(float(d.amount_paise) / 100.0 for d in recent_similar)

    ctx = EngineContext(
        amount=payload.amount,
        category=payload.category,
        is_essential=payload.is_essential,
        monthly_income=profile.monthly_income if profile and profile.monthly_income > 0 else None,
        hourly_earnings=profile.hourly_earnings if profile and profile.hourly_earnings > 0 else None,
        monthly_hours=profile.monthly_hours if profile and profile.monthly_hours > 0 else 160.0,
        discretionary_budget=profile.discretionary_budget if profile and profile.discretionary_budget > 0 else None,
        essential_expenses=profile.essential_expenses if profile and profile.essential_expenses > 0 else None,
        spends_per_day=float(profile.spends_per_day) if profile and profile.spends_per_day > 0 else None,
        small_spend_total=profile.small_spend_total if profile and profile.small_spend_total > 0 else None,
        similar_last_30d=similar_last_30d,
        similar_count_30d=similar_count_30d,
        goal_title=active_goal.title if active_goal else None,
        goal_target=active_goal.target_amount if active_goal and active_goal.target_amount > 0 else None,
        goal_saved=active_goal.saved_amount if active_goal else None,
        goal_monthly=active_goal.monthly_contribution if active_goal and active_goal.monthly_contribution > 0 else None,
    )

    result = classify(ctx)
    reason_sentences = [r.sentence for r in result.reasons]

    log = DecisionLog(
        user_id=current_user.id,
        amount_paise=int(round(payload.amount * 100)),
        category=payload.category,
        decision=result.verdict,
        reasons=reason_sentences,
        planned_date=planned_date,
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    return _format_engine_result(result, str(log.id))


@router.post("/simulate/guest", response_model=SimulateResponse)
def simulate_guest(payload: GuestSimulateRequest):
    ctx = EngineContext(
        amount=payload.amount,
        category=payload.category,
        is_essential=payload.is_essential,
        monthly_income=payload.monthly_income,
        hourly_earnings=payload.hourly_earnings,
        monthly_hours=payload.monthly_hours,
        discretionary_budget=payload.discretionary_budget,
        essential_expenses=payload.essential_expenses,
        spends_per_day=payload.spends_per_day,
        small_spend_total=payload.small_spend_total,
        similar_last_30d=payload.similar_last_30d,
        similar_count_30d=payload.similar_count_30d,
        goal_title=payload.goal_title,
        goal_target=payload.goal_target,
        goal_saved=payload.goal_saved,
        goal_monthly=payload.goal_monthly,
    )
    result = classify(ctx)
    return _format_engine_result(result, None)


@router.get("/categories", response_model=List[str])
def list_categories():
    return list(ALL_CATEGORIES)
