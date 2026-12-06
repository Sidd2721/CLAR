from fastapi import APIRouter, Depends
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.models import DecisionFeedback
from backend.db.repository import (
    _to_uuid,
    delete_user_data,
    get_goals,
    get_profile,
    get_sandbox_scenarios,
    get_user_by_id,
    list_decisions_filtered,
)
from backend.db.session import get_db
from backend.sandbox.balance import _SANDBOX_BALANCES
from backend.sandbox.ledger import _SANDBOX_LEDGER, get_ledger
from backend.schemas.me import MeDeleteResponse, MeExportResponse

security = HTTPBearer()

router = APIRouter(
    prefix="/me",
    tags=["Account"],
    dependencies=[Depends(security)],
)


@router.get("/export", response_model=MeExportResponse)
def export_my_data(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = _to_uuid(user["user_id"])
    user_row = get_user_by_id(db, uid)
    profile = get_profile(db, uid)
    goals = get_goals(db, uid)
    decisions = list_decisions_filtered(db, uid, limit=None, offset=0)
    feedbacks = (
        db.query(DecisionFeedback)
        .filter(DecisionFeedback.user_id == uid)
        .order_by(DecisionFeedback.created_at.desc())
        .all()
    )
    sandbox_rows = get_sandbox_scenarios(db, uid)

    return MeExportResponse(
        user={
            "id": str(uid),
            "email": user_row.email if user_row else user.get("email"),
            "created_at": user_row.created_at.isoformat() if user_row else None,
        },
        profile=(
            {
                "monthly_income_paise": profile.monthly_income_paise,
                "hourly_income_paise": profile.hourly_income_paise,
                "persona": profile.persona,
                "active_goal_id": (
                    str(profile.active_goal_id) if profile.active_goal_id else None
                ),
                "goal_active": profile.goal_active,
                "daily_spend_count": profile.daily_spend_count,
                "monthly_micro_spend_total_paise": profile.monthly_micro_spend_total_paise,
                "created_at": profile.created_at.isoformat(),
                "updated_at": profile.updated_at.isoformat(),
            }
            if profile
            else None
        ),
        goals=[
            {
                "id": str(g.id),
                "title": g.title,
                "target_amount_paise": g.target_amount_paise,
                "saved_amount_paise": g.saved_amount_paise,
                "target_date": g.target_date.isoformat() if g.target_date else None,
                "monthly_amount_paise": g.monthly_amount_paise,
                "is_active": g.is_active,
                "created_at": g.created_at.isoformat(),
                "updated_at": g.updated_at.isoformat(),
            }
            for g in goals
        ],
        decisions=[
            {
                "id": str(d.id),
                "amount_paise": d.amount_paise,
                "category": d.category,
                "decision": d.decision,
                "reasons": d.reasons,
                "created_at": d.created_at.isoformat(),
            }
            for d in decisions
        ],
        feedback=[
            {
                "id": str(f.id),
                "decision_id": str(f.decision_id),
                "outcome": f.outcome,
                "notes": f.notes,
                "created_at": f.created_at.isoformat(),
                "updated_at": f.updated_at.isoformat(),
            }
            for f in feedbacks
        ],
        sandbox={
            "scenarios": [
                {
                    "id": str(s.id),
                    "name": s.name,
                    "amount_paise": s.amount_paise,
                    "category": s.category,
                    "decision": s.decision,
                    "reasons": s.reasons,
                    "created_at": s.created_at.isoformat(),
                }
                for s in sandbox_rows
            ],
            "ledger": get_ledger(str(uid)),
        },
    )


@router.delete("", response_model=MeDeleteResponse)
@router.delete("/", response_model=MeDeleteResponse)
def delete_my_account(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = _to_uuid(user["user_id"])
    uid_str = str(uid)
    delete_user_data(db, uid)
    _SANDBOX_BALANCES.pop(uid_str, None)
    _SANDBOX_LEDGER.pop(uid_str, None)
    return MeDeleteResponse(deleted=True, user_id=uid_str)
