from fastapi import APIRouter, Depends
from backend.core.dependencies import get_current_user
from backend.schemas.intent import IntentSchema
from backend.reasoning.models import SpendingIntent
from backend.sandbox.simulate import sandbox_simulate
from backend.sandbox.ledger import get_ledger
from fastapi.security import HTTPBearer

security = HTTPBearer()

router = APIRouter(
    prefix="/sandbox",
    tags=["Sandbox"],
    dependencies=[Depends(security)]
)

@router.post("/simulate")
def sandbox_simulation(
    intent: IntentSchema,
    user=Depends(get_current_user),
):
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

    return sandbox_simulate(user["sub"], logic_input)


@router.get("/ledger")
def sandbox_ledger(user=Depends(get_current_user)):
    return get_ledger(user["sub"])
