from backend.reasoning.models import RuleResult


def goal_check_rule(goal_active: bool, amount: float, monthly_income: float) -> RuleResult | None:
    if not goal_active:
        return None

    if amount >= 0.2 * monthly_income:
        return RuleResult(
            decision_weight=3,
            reason_code="GOAL_CONFLICT",
        )
    return None
