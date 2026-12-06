from backend.reasoning.models import RuleResult


def micro_leak_rule(monthly_micro_spend_total: float) -> RuleResult | None:
    if monthly_micro_spend_total >= 3000:
        return RuleResult(
            decision_weight=2,
            reason_code="MICRO_LEAK",
        )
    return None
