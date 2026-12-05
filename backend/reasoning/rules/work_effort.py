from backend.reasoning.models import RuleResult

def work_effort_rule(amount: float, hourly_income: float) -> RuleResult | None:
    # Safety: If income is 0 or negative, we can't calculate work effort
    if hourly_income <= 0:
        return None

    hours_required = amount / hourly_income

    # If the item costs more than a full day's work (8 hours)
    if hours_required >= 8:
        return RuleResult(
            decision_weight=2,
            reason_code="WORK_EFFORT",
        )
    return None