from __future__ import annotations

import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.dates import validate_target_date
from backend.core.security import get_current_user
from backend.db.models import DecisionLog, Goal, User
from backend.db.session import get_db
from backend.reasoning.engine import ESSENTIAL_CATEGORIES
from backend.schemas.api import (
    GoalCreateRequest,
    GoalImpactResponse,
    GoalResponse,
    GoalUpdateRequest,
)

router = APIRouter(prefix="/goals", tags=["Goals"])


def _parse_uuid(raw: str) -> uuid.UUID:
    try:
        return uuid.UUID(raw)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")


def _goal_to_response(g: Goal) -> GoalResponse:
    return GoalResponse(
        id=str(g.id),
        title=g.title,
        target_amount=round(float(g.target_amount), 2),
        saved_amount=round(float(g.saved_amount), 2),
        monthly_contribution=round(float(g.monthly_contribution), 2),
        is_active=bool(g.is_active),
        created_at=g.created_at.isoformat(),
        target_date=g.target_date,
    )


@router.get("", response_model=List[GoalResponse])
def list_goals(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(Goal)
        .filter(Goal.user_id == current_user.id)
        .order_by(Goal.created_at.desc())
        .all()
    )
    return [_goal_to_response(g) for g in rows]


@router.post("", response_model=GoalResponse)
def create_goal(
    payload: GoalCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validated_target_date = validate_target_date(payload.target_date)
    if payload.is_active:
        db.query(Goal).filter(Goal.user_id == current_user.id).update(
            {Goal.is_active: False, Goal.active: False}
        )

    goal = Goal(
        user_id=current_user.id,
        title=payload.title.strip(),
        target_amount=payload.target_amount,
        saved_amount=payload.saved_amount,
        monthly_contribution=payload.monthly_contribution,
        is_active=payload.is_active,
        active=payload.is_active,
        target_date=validated_target_date,
        target_amount_paise=int(round(payload.target_amount * 100)),
        saved_amount_paise=int(round(payload.saved_amount * 100)),
        monthly_amount_paise=int(round(payload.monthly_contribution * 100)),
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return _goal_to_response(goal)


@router.get("/{goal_id}", response_model=GoalResponse, include_in_schema=False)
def get_goal(
    goal_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    gid = _parse_uuid(goal_id)
    goal = db.query(Goal).filter(Goal.id == gid, Goal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")
    return _goal_to_response(goal)


@router.put("/{goal_id}", response_model=GoalResponse)
def update_goal(
    goal_id: str,
    payload: GoalUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    gid = _parse_uuid(goal_id)
    goal = db.query(Goal).filter(Goal.id == gid, Goal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    if payload.is_active is True:
        db.query(Goal).filter(Goal.user_id == current_user.id, Goal.id != gid).update(
            {Goal.is_active: False, Goal.active: False}
        )

    if payload.title is not None:
        goal.title = payload.title.strip()
    if payload.target_amount is not None:
        goal.target_amount = payload.target_amount
        goal.target_amount_paise = int(round(payload.target_amount * 100))
    if payload.saved_amount is not None:
        goal.saved_amount = payload.saved_amount
        goal.saved_amount_paise = int(round(payload.saved_amount * 100))
    if payload.monthly_contribution is not None:
        goal.monthly_contribution = payload.monthly_contribution
        goal.monthly_amount_paise = int(round(payload.monthly_contribution * 100))
    if payload.is_active is not None:
        goal.is_active = payload.is_active
        goal.active = payload.is_active
    if "target_date" in payload.model_fields_set:
        goal.target_date = validate_target_date(payload.target_date)

    db.commit()
    db.refresh(goal)
    return _goal_to_response(goal)


@router.delete("/{goal_id}")
def delete_goal(
    goal_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    gid = _parse_uuid(goal_id)
    goal = db.query(Goal).filter(Goal.id == gid, Goal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")
    db.delete(goal)
    db.commit()
    return {"ok": True, "deleted_id": str(gid)}


@router.get("/{goal_id}/impact", response_model=GoalImpactResponse)
def goal_impact(
    goal_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    gid = _parse_uuid(goal_id)
    goal = db.query(Goal).filter(Goal.id == gid, Goal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    latest_non_essential = (
        db.query(DecisionLog)
        .filter(
            DecisionLog.user_id == current_user.id,
            DecisionLog.category.notin_(ESSENTIAL_CATEGORIES),
        )
        .order_by(DecisionLog.created_at.desc())
        .limit(10)
        .all()
    )

    non_essential_total = sum(float(d.amount_paise) / 100.0 for d in latest_non_essential)

    months_now = None
    months_if_all = None
    if goal.target_amount > 0 and goal.monthly_contribution > 0:
        remaining = max(0.0, goal.target_amount - max(0.0, goal.saved_amount))
        months_now = round(remaining / goal.monthly_contribution, 1)
        months_if_all = round((remaining + non_essential_total) / goal.monthly_contribution, 1)

    return GoalImpactResponse(
        goal_id=str(goal.id),
        goal_title=goal.title,
        months_now=months_now,
        months_if_all_funded_from_goal=months_if_all,
        decisions_considered=len(latest_non_essential),
    )
