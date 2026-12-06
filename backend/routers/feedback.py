from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.repository import upsert_decision_feedback
from backend.db.session import get_db
from backend.schemas.feedback import FeedbackRequest, FeedbackResponse, OutcomeType

security = HTTPBearer()

router = APIRouter(
    prefix="/decisions",
    tags=["Feedback"],
    dependencies=[Depends(security)],
)


@router.post("/{decision_id}/feedback", response_model=FeedbackResponse)
def record_decision_feedback(
    decision_id: UUID,
    payload: FeedbackRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    feedback = upsert_decision_feedback(
        db,
        decision_id=decision_id,
        user_id=user["user_id"],
        outcome=payload.outcome.value,
        notes=payload.notes,
    )
    if feedback is None:
        raise HTTPException(status_code=404, detail="Decision not found")

    return FeedbackResponse(
        id=str(feedback.id),
        decision_id=str(feedback.decision_id),
        outcome=OutcomeType(feedback.outcome),
        notes=feedback.notes,
        updated_at=feedback.updated_at.isoformat(),
    )
