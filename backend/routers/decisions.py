from __future__ import annotations

import csv
import io
import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.core.dates import resolve_date_range_utc
from backend.core.security import get_current_user
from backend.db.models import DecisionFeedback, DecisionLog, User
from backend.db.session import get_db
from backend.schemas.api import (
    DecisionItemResponse,
    DecisionsListResponse,
    OutcomeRequest,
    OutcomeResponse,
)

router = APIRouter(prefix="/decisions", tags=["Decisions"])


def _parse_uuid(raw: str) -> uuid.UUID:
    try:
        return uuid.UUID(raw)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Decision not found")


def _month_bounds(month: str) -> tuple[datetime, datetime]:
    try:
        year_s, mon_s = month.split("-")
        year, mon = int(year_s), int(mon_s)
        if not (1 <= mon <= 12) or len(year_s) != 4:
            raise ValueError
    except ValueError:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid month format (YYYY-MM)")
    start = datetime(year, mon, 1, tzinfo=timezone.utc)
    if mon == 12:
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end = datetime(year, mon + 1, 1, tzinfo=timezone.utc)
    return start, end


@router.get("", response_model=DecisionsListResponse)
def list_decisions(
    month: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    verdict: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(DecisionLog).filter(DecisionLog.user_id == current_user.id)
    date_range = resolve_date_range_utc(date_from, date_to, month_given=bool(month))
    if date_range is not None:
        start, end, _, _ = date_range
        q = q.filter(DecisionLog.created_at >= start, DecisionLog.created_at < end)
    elif month:
        start, end = _month_bounds(month)
        q = q.filter(DecisionLog.created_at >= start, DecisionLog.created_at < end)
    if verdict:
        q = q.filter(DecisionLog.decision == verdict.strip().upper())
    if category:
        q = q.filter(DecisionLog.category == category.strip().lower())

    total = q.count()
    rows = q.order_by(DecisionLog.created_at.desc()).offset(offset).limit(limit).all()

    row_ids = [r.id for r in rows]
    outcome_map: dict[str, str] = {}
    if row_ids:
        feedbacks = (
            db.query(DecisionFeedback)
            .filter(
                DecisionFeedback.user_id == current_user.id,
                DecisionFeedback.decision_id.in_(row_ids),
            )
            .all()
        )
        outcome_map = {str(fb.decision_id): fb.outcome for fb in feedbacks}

    items = [
        DecisionItemResponse(
            id=str(r.id),
            amount=round(float(r.amount_paise) / 100.0, 2),
            category=r.category,
            verdict=r.decision,
            reasons=list(r.reasons or []),
            created_at=r.created_at.isoformat(),
            outcome=outcome_map.get(str(r.id)),
            planned_date=r.planned_date,
        )
        for r in rows
    ]
    return DecisionsListResponse(total=total, items=items, outcome_map=outcome_map)


@router.get("/export/csv")
def export_decisions_csv(
    month: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    verdict: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(DecisionLog).filter(DecisionLog.user_id == current_user.id)
    date_range = resolve_date_range_utc(date_from, date_to, month_given=bool(month))
    if date_range is not None:
        start, end, _, _ = date_range
        q = q.filter(DecisionLog.created_at >= start, DecisionLog.created_at < end)
    elif month:
        start, end = _month_bounds(month)
        q = q.filter(DecisionLog.created_at >= start, DecisionLog.created_at < end)
    if verdict:
        q = q.filter(DecisionLog.decision == verdict.strip().upper())
    if category:
        q = q.filter(DecisionLog.category == category.strip().lower())

    rows = q.order_by(DecisionLog.created_at.desc()).all()
    feedbacks = (
        db.query(DecisionFeedback)
        .filter(DecisionFeedback.user_id == current_user.id)
        .all()
    )
    outcome_map = {str(fb.decision_id): fb.outcome for fb in feedbacks}

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "amount", "category", "verdict", "outcome", "reasons", "created_at", "planned_date"])
    for r in rows:
        writer.writerow([
            str(r.id),
            f"{float(r.amount_paise) / 100.0:.2f}",
            r.category,
            r.decision,
            outcome_map.get(str(r.id), "undecided"),
            " | ".join(r.reasons or []),
            r.created_at.isoformat(),
            r.planned_date.isoformat() if r.planned_date else "",
        ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=clar-decisions.csv"},
    )


@router.get("/{decision_id}", response_model=DecisionItemResponse)
def get_decision(
    decision_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dec_uuid = _parse_uuid(decision_id)
    row = (
        db.query(DecisionLog)
        .filter(DecisionLog.id == dec_uuid, DecisionLog.user_id == current_user.id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Decision not found")

    fb = (
        db.query(DecisionFeedback)
        .filter(
            DecisionFeedback.decision_id == row.id,
            DecisionFeedback.user_id == current_user.id,
        )
        .first()
    )
    return DecisionItemResponse(
        id=str(row.id),
        amount=round(float(row.amount_paise) / 100.0, 2),
        category=row.category,
        verdict=row.decision,
        reasons=list(row.reasons or []),
        created_at=row.created_at.isoformat(),
        outcome=fb.outcome if fb else None,
        planned_date=row.planned_date,
    )


@router.post("/{decision_id}/outcome", response_model=OutcomeResponse)
def record_outcome(
    decision_id: str,
    payload: OutcomeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dec_uuid = _parse_uuid(decision_id)
    row = (
        db.query(DecisionLog)
        .filter(DecisionLog.id == dec_uuid, DecisionLog.user_id == current_user.id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Decision not found")

    fb = (
        db.query(DecisionFeedback)
        .filter(
            DecisionFeedback.decision_id == row.id,
            DecisionFeedback.user_id == current_user.id,
        )
        .first()
    )
    if fb is None:
        fb = DecisionFeedback(
            decision_id=row.id,
            user_id=current_user.id,
            outcome=payload.outcome,
        )
        db.add(fb)
    else:
        fb.outcome = payload.outcome
    db.commit()
    return OutcomeResponse(decision_id=str(row.id), outcome=payload.outcome)


@router.delete("/{decision_id}")
def delete_decision(
    decision_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dec_uuid = _parse_uuid(decision_id)
    row = (
        db.query(DecisionLog)
        .filter(DecisionLog.id == dec_uuid, DecisionLog.user_id == current_user.id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Decision not found")

    db.delete(row)
    db.commit()
    return {"ok": True, "deleted_id": str(dec_uuid)}
