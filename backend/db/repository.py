from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from backend.db.models import (
    DecisionFeedback,
    DecisionLog,
    Goal,
    Profile,
    SandboxScenario,
    User,
)


def _to_uuid(value: UUID | str) -> UUID:
    return value if isinstance(value, UUID) else UUID(str(value))


def rupees_to_paise(amount: Decimal | int | float | str) -> int:
    dec = Decimal(str(amount))
    return int((dec * Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def get_user_by_id(db: Session, user_id: UUID | str) -> Optional[User]:
    return db.query(User).filter(User.id == _to_uuid(user_id)).first()


def log_decision(
    db: Session,
    *,
    user_id: UUID | str,
    decision: str,
    reasons: list[str],
    category: str,
    amount: Decimal | int | float | None = None,
    amount_paise: int | None = None,
) -> DecisionLog:
    """
    Store a decision log scoped to user_id.
    Money is persisted strictly as integer paise.
    """
    if amount_paise is None:
        if amount is None:
            raise ValueError("Either amount_paise or amount must be provided")
        amount_paise = rupees_to_paise(amount)

    amount_paise_int = int(amount_paise)
    if amount_paise_int <= 0:
        raise ValueError("amount_paise must be positive")

    record = DecisionLog(
        user_id=_to_uuid(user_id),
        decision=decision,
        reasons=list(reasons),
        amount_paise=amount_paise_int,
        category=category,
    )

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_recent_decisions(
    db: Session,
    user_id: UUID | str,
    limit: int = 10,
) -> list[DecisionLog]:
    """
    Fetch recent decision logs scoped to user_id.
    """
    return (
        db.query(DecisionLog)
        .filter(DecisionLog.user_id == _to_uuid(user_id))
        .order_by(DecisionLog.created_at.desc())
        .limit(limit)
        .all()
    )


def get_decision_by_id(
    db: Session,
    decision_id: UUID | str,
    user_id: UUID | str,
) -> Optional[DecisionLog]:
    """
    Fetch a single decision log only if it belongs to user_id.
    """
    return (
        db.query(DecisionLog)
        .filter(
            DecisionLog.id == _to_uuid(decision_id),
            DecisionLog.user_id == _to_uuid(user_id),
        )
        .first()
    )


def get_profile(db: Session, user_id: UUID | str) -> Optional[Profile]:
    return (
        db.query(Profile)
        .filter(Profile.user_id == _to_uuid(user_id))
        .first()
    )


def get_goals(db: Session, user_id: UUID | str) -> list[Goal]:
    return (
        db.query(Goal)
        .filter(Goal.user_id == _to_uuid(user_id))
        .order_by(Goal.created_at.desc())
        .all()
    )


def get_goal_by_id(
    db: Session,
    goal_id: UUID | str,
    user_id: UUID | str,
) -> Optional[Goal]:
    return (
        db.query(Goal)
        .filter(
            Goal.id == _to_uuid(goal_id),
            Goal.user_id == _to_uuid(user_id),
        )
        .first()
    )


def upsert_decision_feedback(
    db: Session,
    *,
    decision_id: UUID | str,
    user_id: UUID | str,
    outcome: str,
    notes: Optional[str] = None,
) -> Optional[DecisionFeedback]:
    """
    Create or update feedback only for a decision owned by user_id.
    Returns None if the decision does not exist or belongs to another user.
    """
    uid = _to_uuid(user_id)
    did = _to_uuid(decision_id)

    decision = get_decision_by_id(db, did, uid)
    if decision is None:
        return None

    existing = (
        db.query(DecisionFeedback)
        .filter(
            DecisionFeedback.decision_id == did,
            DecisionFeedback.user_id == uid,
        )
        .first()
    )
    if existing:
        existing.outcome = outcome
        existing.notes = notes
        db.commit()
        db.refresh(existing)
        return existing

    feedback = DecisionFeedback(
        decision_id=did,
        user_id=uid,
        outcome=outcome,
        notes=notes,
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback


def get_sandbox_scenarios(db: Session, user_id: UUID | str) -> list[SandboxScenario]:
    return (
        db.query(SandboxScenario)
        .filter(SandboxScenario.user_id == _to_uuid(user_id))
        .order_by(SandboxScenario.created_at.desc())
        .all()
    )


def get_sandbox_scenario_by_id(
    db: Session,
    scenario_id: UUID | str,
    user_id: UUID | str,
) -> Optional[SandboxScenario]:
    return (
        db.query(SandboxScenario)
        .filter(
            SandboxScenario.id == _to_uuid(scenario_id),
            SandboxScenario.user_id == _to_uuid(user_id),
        )
        .first()
    )


def get_dashboard_summary(db: Session, user_id: UUID | str) -> dict[str, Any]:
    """
    Compute uncapped dashboard totals via SQL COUNT and SUM over all of the user's
    decision_logs, plus outcome totals joined from decision_feedback.
    """
    uid = _to_uuid(user_id)

    verdict_rows = (
        db.query(
            DecisionLog.decision,
            func.count(DecisionLog.id),
            func.coalesce(func.sum(DecisionLog.amount_paise), 0),
        )
        .filter(DecisionLog.user_id == uid)
        .group_by(DecisionLog.decision)
        .all()
    )

    result: dict[str, Any] = {
        "ALLOW": 0,
        "WARN": 0,
        "REFLECT": 0,
        "decisions_checked": 0,
        "amount_evaluated_paise": 0,
        "outcomes": {
            "purchased": 0,
            "delayed": 0,
            "skipped": 0,
            "undecided": 0,
        },
    }

    for decision, count, amount_sum in verdict_rows:
        count_int = int(count or 0)
        amount_int = int(amount_sum or 0)
        if decision in ("ALLOW", "WARN", "REFLECT"):
            result[decision] = count_int
        result["decisions_checked"] += count_int
        result["amount_evaluated_paise"] += amount_int

    outcome_rows = (
        db.query(
            DecisionFeedback.outcome,
            func.count(DecisionFeedback.id),
        )
        .join(DecisionLog, DecisionFeedback.decision_id == DecisionLog.id)
        .filter(DecisionLog.user_id == uid)
        .group_by(DecisionFeedback.outcome)
        .all()
    )

    for outcome, count in outcome_rows:
        if outcome in result["outcomes"]:
            result["outcomes"][outcome] = int(count or 0)

    return result


def list_decisions_filtered(
    db: Session,
    user_id: UUID | str,
    *,
    limit: Optional[int] = 20,
    offset: int = 0,
    year: Optional[int] = None,
    month: Optional[int] = None,
    verdict: Optional[str] = None,
    category: Optional[str] = None,
) -> list[DecisionLog]:
    """
    Fetch user's decision logs with optional year/month/verdict/category filters
    and pagination, eagerly loading decision_feedback.
    """
    uid = _to_uuid(user_id)
    query = (
        db.query(DecisionLog)
        .options(joinedload(DecisionLog.feedback))
        .filter(DecisionLog.user_id == uid)
    )

    if year is not None:
        if month is not None:
            start = datetime(year, month, 1, tzinfo=timezone.utc)
            if month == 12:
                end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        else:
            start = datetime(year, 1, 1, tzinfo=timezone.utc)
            end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        query = query.filter(DecisionLog.created_at >= start, DecisionLog.created_at < end)

    if verdict is not None:
        query = query.filter(DecisionLog.decision == verdict)

    if category is not None:
        query = query.filter(DecisionLog.category == category)

    query = query.order_by(DecisionLog.created_at.desc(), DecisionLog.id.desc())
    if offset:
        query = query.offset(offset)
    if limit is not None:
        query = query.limit(limit)

    return query.all()


def get_or_create_profile(db: Session, user_id: UUID | str) -> Profile:
    uid = _to_uuid(user_id)
    profile = get_profile(db, uid)
    if profile is None:
        profile = Profile(user_id=uid)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def upsert_profile(
    db: Session,
    user_id: UUID | str,
    updates: dict[str, Any],
) -> Profile:
    uid = _to_uuid(user_id)
    profile = get_or_create_profile(db, uid)
    for field, value in updates.items():
        if value is not None and hasattr(profile, field):
            setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


def create_goal(
    db: Session,
    user_id: UUID | str,
    *,
    title: str,
    target_amount_paise: int,
    saved_amount_paise: int = 0,
    target_date: Optional[date] = None,
    monthly_amount_paise: int = 0,
    is_active: bool = True,
) -> Goal:
    uid = _to_uuid(user_id)
    if is_active:
        db.query(Goal).filter(Goal.user_id == uid, Goal.is_active.is_(True)).update(
            {"is_active": False}, synchronize_session="fetch"
        )

    goal = Goal(
        user_id=uid,
        title=title,
        target_amount_paise=int(target_amount_paise),
        saved_amount_paise=int(saved_amount_paise),
        target_date=target_date,
        monthly_amount_paise=int(monthly_amount_paise),
        is_active=bool(is_active),
    )
    db.add(goal)
    db.flush()

    if is_active:
        profile = get_profile(db, uid)
        if profile is None:
            profile = Profile(user_id=uid, active_goal_id=goal.id, goal_active=True)
            db.add(profile)
        else:
            profile.active_goal_id = goal.id
            profile.goal_active = True

    db.commit()
    db.refresh(goal)
    return goal


def update_goal(
    db: Session,
    goal_id: UUID | str,
    user_id: UUID | str,
    updates: dict[str, Any],
) -> Optional[Goal]:
    uid = _to_uuid(user_id)
    gid = _to_uuid(goal_id)
    goal = get_goal_by_id(db, gid, uid)
    if goal is None:
        return None

    activating = updates.get("is_active") is True
    deactivating = updates.get("is_active") is False

    if activating:
        db.query(Goal).filter(
            Goal.user_id == uid,
            Goal.id != gid,
            Goal.is_active.is_(True),
        ).update({"is_active": False}, synchronize_session="fetch")

    for field, value in updates.items():
        if field == "target_date" and hasattr(goal, field):
            setattr(goal, field, value)
        elif value is not None and hasattr(goal, field):
            setattr(goal, field, value)

    if activating:
        profile = get_profile(db, uid)
        if profile is None:
            profile = Profile(user_id=uid, active_goal_id=goal.id, goal_active=True)
            db.add(profile)
        else:
            profile.active_goal_id = goal.id
            profile.goal_active = True
    elif deactivating:
        profile = get_profile(db, uid)
        if profile is not None and profile.active_goal_id == goal.id:
            profile.active_goal_id = None
            profile.goal_active = False

    db.commit()
    db.refresh(goal)
    return goal


def delete_user_data(db: Session, user_id: UUID | str) -> None:
    uid = _to_uuid(user_id)
    # Clear active_goal_id first so FK constraints never block goal deletion
    db.query(Profile).filter(Profile.user_id == uid).update(
        {"active_goal_id": None}, synchronize_session=False
    )
    db.query(DecisionFeedback).filter(DecisionFeedback.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(DecisionLog).filter(DecisionLog.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(Goal).filter(Goal.user_id == uid).delete(synchronize_session=False)
    db.query(Profile).filter(Profile.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(SandboxScenario).filter(SandboxScenario.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(User).filter(User.id == uid).delete(synchronize_session=False)
    db.commit()
