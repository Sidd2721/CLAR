from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.models import Goal
from backend.db.repository import create_goal, get_goals, update_goal
from backend.db.session import get_db
from backend.schemas.goals import GoalCreateRequest, GoalResponse, GoalUpdateRequest

security = HTTPBearer()

router = APIRouter(
    prefix="/goals",
    tags=["Goals"],
    dependencies=[Depends(security)],
)


def _serialize_goal(goal: Goal) -> GoalResponse:
    return GoalResponse(
        id=str(goal.id),
        title=goal.title,
        target_amount_paise=goal.target_amount_paise,
        saved_amount_paise=goal.saved_amount_paise,
        target_date=goal.target_date,
        monthly_amount_paise=goal.monthly_amount_paise,
        is_active=goal.is_active,
        created_at=goal.created_at.isoformat(),
        updated_at=goal.updated_at.isoformat(),
    )


@router.get("", response_model=list[GoalResponse])
@router.get("/", response_model=list[GoalResponse])
def list_user_goals(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goals = get_goals(db, user["user_id"])
    return [_serialize_goal(g) for g in goals]


@router.post("", response_model=GoalResponse, status_code=201)
@router.post("/", response_model=GoalResponse, status_code=201)
def create_user_goal(
    payload: GoalCreateRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = create_goal(
        db,
        user["user_id"],
        title=payload.title,
        target_amount_paise=payload.target_amount_paise,
        saved_amount_paise=payload.saved_amount_paise,
        target_date=payload.target_date,
        monthly_amount_paise=payload.monthly_amount_paise,
        is_active=payload.is_active,
    )
    return _serialize_goal(goal)


@router.patch("/{goal_id}", response_model=GoalResponse)
def patch_user_goal(
    goal_id: UUID,
    payload: GoalUpdateRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updates = payload.model_dump(exclude_unset=True)
    goal = update_goal(db, goal_id, user["user_id"], updates)
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    return _serialize_goal(goal)
