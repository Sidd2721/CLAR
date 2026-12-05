from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.core.dependencies import get_current_user
from backend.db.session import get_db
from backend.db.models import DecisionLog

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


@router.get("/summary")
def dashboard_summary(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns aggregated decision counts for dashboard graphs.
    Frontend NEVER sees raw DB rows.
    """

    rows = (
        db.query(
            DecisionLog.decision,
            func.count(DecisionLog.id)
        )
        .filter(DecisionLog.user_id == user["sub"])
        .group_by(DecisionLog.decision)
        .all()
    )

    # Stable, frontend-safe shape
    result = {
        "ALLOW": 0,
        "WARN": 0,
        "REFLECT": 0,
    }

    for decision, count in rows:
        result[decision] = count

    return result
