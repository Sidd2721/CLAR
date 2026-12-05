from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.db.session import get_db
from backend.db.models import DecisionLog
from backend.core.dependencies import get_current_user

router = APIRouter(prefix="/decisions", tags=["Decisions"])


@router.get("/")
def list_decisions(
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    decisions = (
        db.query(DecisionLog)
        .filter(DecisionLog.user_id == user["user_id"])
        .order_by(DecisionLog.created_at.desc())
        .limit(20)
        .all()
    )

    return [
        {
            "id": d.id,
            "amount": d.amount,
            "category": d.category,
            "decision": d.decision,
            "created_at": d.created_at.isoformat(),
        }
        for d in decisions
    ]
