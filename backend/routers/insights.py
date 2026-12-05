from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import date

from backend.core.dependencies import get_current_user
from backend.db.session import get_db
from backend.db.models import DecisionLog   # ✅ CORRECT IMPORT

router = APIRouter(tags=["Insights"])


@router.get("/insights/monthly")
def monthly_insights(
    year: int = Query(...),
    month: int = Query(...),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    start = date(year, month, 1)

    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)

    logs = (
        db.query(DecisionLog)
        .filter(DecisionLog.user_id == user["user_id"])
        .filter(DecisionLog.created_at >= start)
        .filter(DecisionLog.created_at < end)
        .all()
    )

    total = len(logs)
    allow = len([l for l in logs if l.decision == "ALLOW"])
    warn = len([l for l in logs if l.decision == "WARN"])
    reflect = len([l for l in logs if l.decision == "REFLECT"])

    return {
        "year": year,
        "month": month,
        "total": total,
        "allow": allow,
        "warn": warn,
        "reflect": reflect,
        "mindful_rate": round(((total - allow) / total) * 100, 2) if total else 0,
    }
