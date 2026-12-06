from backend.reasoning.engine import evaluate_intent
from backend.reasoning.models import SpendingIntent
from backend.sandbox.balance import get_balance, set_balance
from backend.sandbox.ledger import add_entry


def sandbox_simulate(user_id: str, intent: SpendingIntent) -> dict:
    balance = get_balance(user_id)

    # Call REAL logic
    result = evaluate_intent(intent)

    # Fake effect (only if allowed)
    if result.decision == "ALLOW" and intent.amount <= balance:
        set_balance(user_id, balance - intent.amount)

    add_entry(user_id, intent.amount, result.decision)

    return {
        "decision": result.decision,
        "reasons": result.reasons,
        "remaining_balance": get_balance(user_id),
    }
