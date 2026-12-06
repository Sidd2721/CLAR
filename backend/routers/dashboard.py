from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.repository import get_dashboard_summary
from backend.db.session import get_db

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


class OutcomeSummary(BaseModel):
    purchased: int = 0
    delayed: int = 0
    skipped: int = 0
    undecided: int = 0


class DashboardSummaryResponse(BaseModel):
    ALLOW: int
    WARN: int
    REFLECT: int
    decisions_checked: int
    amount_evaluated_paise: int
    outcomes: OutcomeSummary


@router.get("/summary", response_model=DashboardSummaryResponse)
def dashboard_summary(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns aggregated decision counts, total amount evaluated (in paise),
    and outcome counts over ALL of the user's decisions via SQL aggregation.
    """
    return get_dashboard_summary(db, user["user_id"])
