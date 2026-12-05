from backend.reasoning.models import RuleResult


def frequency_rule(daily_spend_count: int) -> RuleResult | None:
    if daily_spend_count >= 5:
        return RuleResult(
            decision_weight=2,
            reason_code="FREQ_HIGH",
        )
    return None
