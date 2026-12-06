from __future__ import annotations

import json
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.security import get_current_user
from backend.db.models import SandboxScenario, User
from backend.db.session import get_db
from backend.schemas.api import (
    SandboxComputeRequest,
    SandboxComputeResponse,
    SandboxItemResponse,
    SandboxSaveRequest,
)

router = APIRouter(prefix="/sandbox", tags=["Sandbox"])


def _compute_projections(amount: float, monthly_saving: float) -> dict[str, dict[str, float]]:
    base = max(amount, monthly_saving)
    return {
        "1m": {"saved": round(base * 1, 2)},
        "3m": {"saved": round(base * 3, 2)},
        "6m": {"saved": round(base * 6, 2)},
        "12m": {"saved": round(base * 12, 2)},
    }


@router.post("/compute", response_model=SandboxComputeResponse)
def sandbox_compute(payload: SandboxComputeRequest):
    inputs = payload.model_dump()
    projections = _compute_projections(payload.amount, payload.monthly_saving)
    return SandboxComputeResponse(
        kind=payload.kind,
        inputs=inputs,
        projections=projections,
    )


@router.post("/save", response_model=SandboxItemResponse)
def sandbox_save(
    payload: SandboxSaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    inputs = payload.inputs if payload.inputs is not None else payload.model_dump(exclude={"inputs", "projections"})
    projections = payload.projections if payload.projections is not None else _compute_projections(payload.amount, 0.0)

    row = SandboxScenario(
        user_id=current_user.id,
        kind=payload.kind,
        name=payload.name.strip(),
        amount_paise=int(round(max(0.0, payload.amount) * 100)),
        category=payload.category,
        decision="ALLOW",
        reasons=[],
        inputs_json=json.dumps(inputs),
        projections_json=json.dumps(projections),
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return SandboxItemResponse(
        id=str(row.id),
        name=row.name,
        kind=row.kind,
        amount=round(float(row.amount_paise) / 100.0, 2),
        category=row.category,
        inputs=json.loads(row.inputs_json or "{}"),
        projections=json.loads(row.projections_json or "{}"),
        created_at=row.created_at.isoformat(),
    )


@router.get("", response_model=List[SandboxItemResponse])
def sandbox_list(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(SandboxScenario)
        .filter(SandboxScenario.user_id == current_user.id)
        .order_by(SandboxScenario.created_at.desc())
        .all()
    )
    return [
        SandboxItemResponse(
            id=str(r.id),
            name=r.name,
            kind=r.kind,
            amount=round(float(r.amount_paise) / 100.0, 2),
            category=r.category,
            inputs=json.loads(r.inputs_json or "{}"),
            projections=json.loads(r.projections_json or "{}"),
            created_at=r.created_at.isoformat(),
        )
        for r in rows
    ]


@router.delete("/{scenario_id}")
def sandbox_delete(
    scenario_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        sid = uuid.UUID(scenario_id)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sandbox scenario not found")

    row = (
        db.query(SandboxScenario)
        .filter(SandboxScenario.id == sid, SandboxScenario.user_id == current_user.id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sandbox scenario not found")

    db.delete(row)
    db.commit()
    return {"ok": True, "deleted_id": str(sid)}
