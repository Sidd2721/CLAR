from fastapi import APIRouter, Depends
from fastapi.security import HTTPBearer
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

# =========================================================
# Endpoint
# =========================================================
@router.post("/simulate", response_model=DecisionResponse)
def simulate_spend(
    intent: IntentSchema,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Convert schema → logic model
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

    # Run decision engine
    result = evaluate_intent(logic_input)

    # 🧾 Persist decision
    log_decision(
        db=db,
        user_id=user["user_id"],  # ✅ normalized key
        decision=result.decision,
        reasons=result.reasons,
        amount=intent.amount,
        category=intent.category.value,
    )

    # API response
    return DecisionResponse(
        decision=DecisionType(result.decision),
        reasons=result.reasons,
    )
