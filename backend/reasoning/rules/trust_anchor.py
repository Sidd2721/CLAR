from backend.reasoning.models import RuleResult


def trust_anchor_rule(amount: float) -> RuleResult | None:
    if amount >= 5000:
        return RuleResult(
            decision_weight=1,
            reason_code="TRUST_ANCHOR",
        )
    return None
