from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.security import get_current_user
from backend.db.models import (
    DecisionFeedback,
    DecisionLog,
    Goal,
    Profile,
    SandboxScenario,
    User,
)
from backend.db.session import get_db
from backend.schemas.api import ProfileResponse, ProfileUpdateRequest

router = APIRouter(prefix="/profile", tags=["Profile"])


def _get_or_create_profile(db: Session, user_id) -> Profile:
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile is None:
        profile = Profile(user_id=user_id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _profile_to_response(p: Profile) -> ProfileResponse:
    return ProfileResponse(
        monthly_income=round(float(p.monthly_income), 2),
        hourly_earnings=round(float(p.hourly_earnings), 2),
        monthly_hours=round(float(p.monthly_hours), 2),
        discretionary_budget=round(float(p.discretionary_budget), 2),
        essential_expenses=round(float(p.essential_expenses), 2),
        spends_per_day=int(p.spends_per_day),
        small_spend_total=round(float(p.small_spend_total), 2),
        persona=p.persona,
    )


@router.get("", response_model=ProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = _get_or_create_profile(db, current_user.id)
    return _profile_to_response(profile)


@router.put("", response_model=ProfileResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = _get_or_create_profile(db, current_user.id)
    if payload.monthly_income is not None:
        profile.monthly_income = payload.monthly_income
        profile.monthly_income_paise = int(round(payload.monthly_income * 100))
    if payload.hourly_earnings is not None:
        profile.hourly_earnings = payload.hourly_earnings
        profile.hourly_income_paise = int(round(payload.hourly_earnings * 100))
    if payload.monthly_hours is not None:
        profile.monthly_hours = payload.monthly_hours
    if payload.discretionary_budget is not None:
        profile.discretionary_budget = payload.discretionary_budget
    if payload.essential_expenses is not None:
        profile.essential_expenses = payload.essential_expenses
    if payload.spends_per_day is not None:
        profile.spends_per_day = payload.spends_per_day
        profile.daily_spend_count = payload.spends_per_day
    if payload.small_spend_total is not None:
        profile.small_spend_total = payload.small_spend_total
        profile.monthly_micro_spend_total_paise = int(round(payload.small_spend_total * 100))
    if payload.persona is not None:
        profile.persona = payload.persona

    db.commit()
    db.refresh(profile)
    return _profile_to_response(profile)


@router.get("/export")
def export_profile_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    goals = db.query(Goal).filter(Goal.user_id == current_user.id).all()
    decisions = (
        db.query(DecisionLog)
        .filter(DecisionLog.user_id == current_user.id)
        .order_by(DecisionLog.created_at.desc())
        .all()
    )
    outcomes = (
        db.query(DecisionFeedback)
        .filter(DecisionFeedback.user_id == current_user.id)
        .all()
    )
    sandbox_items = (
        db.query(SandboxScenario)
        .filter(SandboxScenario.user_id == current_user.id)
        .all()
    )

    return {
        "user": {
            "id": str(current_user.id),
            "email": current_user.email,
            "name": current_user.name,
            "is_guest": bool(current_user.is_guest),
            "created_at": current_user.created_at.isoformat(),
        },
        "profile": _profile_to_response(profile).model_dump() if profile else None,
        "goals": [
            {
                "id": str(g.id),
                "title": g.title,
                "target_amount": g.target_amount,
                "saved_amount": g.saved_amount,
                "monthly_contribution": g.monthly_contribution,
                "is_active": bool(g.is_active),
                "created_at": g.created_at.isoformat(),
            }
            for g in goals
        ],
        "decisions": [
            {
                "id": str(d.id),
                "amount": round(float(d.amount_paise) / 100.0, 2),
                "category": d.category,
                "verdict": d.decision,
                "reasons": list(d.reasons or []),
                "planned_date": d.planned_date.isoformat() if d.planned_date else None,
                "created_at": d.created_at.isoformat(),
            }
            for d in decisions
        ],
        "outcomes": [
            {
                "decision_id": str(o.decision_id),
                "outcome": o.outcome,
                "updated_at": o.updated_at.isoformat(),
            }
            for o in outcomes
        ],
        "sandbox": [
            {
                "id": str(s.id),
                "name": s.name,
                "kind": s.kind,
                "amount": round(float(s.amount_paise) / 100.0, 2),
                "category": s.category,
                "created_at": s.created_at.isoformat(),
            }
            for s in sandbox_items
        ],
    }


@router.delete("/delete")
def delete_profile_and_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.delete(current_user)
    db.commit()
    return {"ok": True, "deleted": True}
