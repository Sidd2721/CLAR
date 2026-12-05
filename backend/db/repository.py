from sqlalchemy.orm import Session
from backend.db.models import DecisionLog


def log_decision(
    db: Session,
    *,
    user_id: str,
    decision: str,
    reasons: list[str],
    amount: float,
    category: str,
) -> None:
    """
    Store a decision log.
    This function NEVER returns sensitive data.
    """

    record = DecisionLog(
        user_id=user_id,
        decision=decision,
        reasons=" | ".join(reasons),
        amount=amount,
        category=category,
    )

    db.add(record)
    db.commit()


def get_recent_decisions(
    db: Session,
    user_id: str,
    limit: int = 10,
):
    """
    Fetch recent decision reflections.
    """
    return (
        db.query(DecisionLog)
        .filter(DecisionLog.user_id == user_id)
        .order_by(DecisionLog.created_at.desc())
        .limit(limit)
        .all()
    )
