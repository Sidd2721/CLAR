from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from datetime import date

from backend.core.dependencies import get_current_user
from backend.db.session import get_db
from backend.db.models import DecisionLog   # ✅ CORRECT IMPORT
from backend.schemas.common import Category
from backend.routers.feedback import router as feedback_router
from backend.routers.goals import router as goals_router
from backend.routers.profile import router as profile_router
from backend.routers.me import router as me_router
from backend.routers.simulate import guest_router as simulate_guest_router

router = APIRouter(tags=["Insights"])
router.include_router(feedback_router)
router.include_router(goals_router)
router.include_router(profile_router)
router.include_router(me_router)
router.include_router(simulate_guest_router)


class MonthlyInsightsResponse(BaseModel):
    year: int
    month: int
    total: int
    allow: int
    warn: int
    reflect: int
    mindful_rate: float


@router.get("/categories", response_model=list[Category])
def list_categories():
    return list(Category)


@router.get("/insights/monthly", response_model=MonthlyInsightsResponse)
def monthly_insights(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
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
