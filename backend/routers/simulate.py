from collections import defaultdict
from threading import Lock
import time

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPBearer
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.session import get_db
from backend.db.repository import log_decision

from backend.schemas.intent import IntentSchema
from backend.schemas.decision import DecisionResponse
from backend.schemas.common import DecisionType

from backend.reasoning.engine import evaluate_intent
from backend.reasoning.models import SpendingIntent

# =========================================================
# Router + Auth
# =========================================================
security = HTTPBearer()

router = APIRouter(
    tags=["Simulation"],
    dependencies=[Depends(security)],  # Swagger + API require auth
)

# Separate router without auth dependency for guest simulation
guest_router = APIRouter(tags=["Simulation"])

# Per-process in-memory sliding-window rate limiter for guest requests.
# NOTE: This state is per-process and is not shared across multiple worker processes.
GUEST_RATE_LIMIT_MAX = 20
GUEST_RATE_LIMIT_WINDOW_SECONDS = 3600
_guest_rate_buckets: dict[str, list[float]] = defaultdict(list)
_guest_rate_lock = Lock()


def reset_guest_rate_limiter() -> None:
    with _guest_rate_lock:
        _guest_rate_buckets.clear()


def _enforce_guest_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    cutoff = now - GUEST_RATE_LIMIT_WINDOW_SECONDS
    with _guest_rate_lock:
        recent = [ts for ts in _guest_rate_buckets[client_ip] if ts > cutoff]
        if len(recent) >= GUEST_RATE_LIMIT_MAX:
            _guest_rate_buckets[client_ip] = recent
            raise HTTPException(
                status_code=429,
                detail="Guest rate limit exceeded (20 requests per hour). Please sign in or try again later.",
            )
        recent.append(now)
        _guest_rate_buckets[client_ip] = recent


def _run_engine(intent: IntentSchema) -> DecisionResponse:
    logic_input = SpendingIntent(
        amount=intent.amount,
        category=intent.category.value,
        persona=intent.persona.value,
        daily_spend_count=intent.daily_spend_count,
        monthly_micro_spend_total=intent.monthly_micro_spend_total,
        monthly_income=intent.monthly_income,
        hourly_income=intent.hourly_income,
        goal_active=intent.goal_active,
    )
    result = evaluate_intent(logic_input)
    return DecisionResponse(
        decision=DecisionType(result.decision),
        reasons=result.reasons,
    )


# =========================================================
# Endpoints
# =========================================================
@router.post("/simulate", response_model=DecisionResponse)
def simulate_spend(
    intent: IntentSchema,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    response = _run_engine(intent)

    # 🧾 Persist decision
    try:
        log_decision(
            db=db,
            user_id=user["user_id"],  # ✅ normalized key
            decision=response.decision.value,
            reasons=response.reasons,
            amount=intent.amount,
            category=intent.category.value,
        )
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=401,
            detail="User account not found for this token. Please log in again.",
        )

    return response


@guest_router.post("/simulate/guest", response_model=DecisionResponse)
def simulate_guest(
    intent: IntentSchema,
    request: Request,
):
    client_ip = request.client.host if request.client else "unknown"
    _enforce_guest_rate_limit(client_ip)
    return _run_engine(intent)
