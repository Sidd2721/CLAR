import csv
import io
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.repository import list_decisions_filtered
from backend.db.session import get_db
from backend.schemas.common import Category, DecisionType
from backend.schemas.feedback import OutcomeType

router = APIRouter(prefix="/decisions", tags=["Decisions"])


class DecisionLogItem(BaseModel):
    id: str
    amount: float
    amount_paise: int
    category: Category
    decision: DecisionType
    outcome: Optional[OutcomeType] = None
    created_at: str


@router.get("", response_model=list[DecisionLogItem])
@router.get("/", response_model=list[DecisionLogItem])
def list_decisions(
    limit: int = Query(default=20, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    year: Optional[int] = Query(default=None, ge=2000, le=2100),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    verdict: Optional[DecisionType] = Query(default=None),
    category: Optional[Category] = Query(default=None),
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    if month is not None and year is None:
        raise HTTPException(
            status_code=422,
            detail="year query parameter is required when month is provided",
        )

    decisions = list_decisions_filtered(
        db,
        user["user_id"],
        limit=limit,
        offset=offset,
        year=year,
        month=month,
        verdict=verdict.value if verdict else None,
        category=category.value if category else None,
    )

    return [
        {
            "id": str(d.id),
            "amount": d.amount,
            "amount_paise": d.amount_paise,
            "category": d.category,
            "decision": d.decision,
            "outcome": d.feedback.outcome if d.feedback else None,
            "created_at": d.created_at.isoformat(),
        }
        for d in decisions
    ]


@router.get("/export")
def export_decisions_csv(
    year: Optional[int] = Query(default=None, ge=2000, le=2100),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    verdict: Optional[DecisionType] = Query(default=None),
    category: Optional[Category] = Query(default=None),
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    if month is not None and year is None:
        raise HTTPException(
            status_code=422,
            detail="year query parameter is required when month is provided",
        )

    decisions = list_decisions_filtered(
        db,
        user["user_id"],
        limit=None,
        offset=0,
        year=year,
        month=month,
        verdict=verdict.value if verdict else None,
        category=category.value if category else None,
    )

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "created_at",
            "amount_inr",
            "amount_paise",
            "category",
            "verdict",
            "outcome",
            "reasons",
        ]
    )
    for d in decisions:
        writer.writerow(
            [
                str(d.id),
                d.created_at.isoformat(),
                str(d.amount),
                d.amount_paise,
                d.category,
                d.decision,
                d.feedback.outcome if d.feedback else "",
                "; ".join(d.reasons or []),
            ]
        )

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="clar-decisions.csv"'
        },
    )
