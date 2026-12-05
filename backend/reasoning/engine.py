from backend.reasoning.decision import Decision
from backend.reasoning.models import DecisionResult
from backend.schemas.intent import IntentSchema
from backend.reasoning.reason_codes import REASONS
from backend.reasoning.rules.frequency import frequency_rule
from backend.reasoning.rules.micro_leak import micro_leak_rule
from backend.reasoning.rules.work_effort import work_effort_rule
from backend.reasoning.rules.goal_check import goal_check_rule
from backend.reasoning.rules.trust_anchor import trust_anchor_rule

def evaluate_intent(intent: IntentSchema) -> DecisionResult:
    rule_results = []

    # Gather all rule outcomes
    potential_results = [
        frequency_rule(intent.daily_spend_count),
        micro_leak_rule(intent.monthly_micro_spend_total),
        work_effort_rule(intent.amount, intent.hourly_income),
        goal_check_rule(intent.goal_active, intent.amount, intent.monthly_income),
        trust_anchor_rule(intent.amount),
    ]

    for result in potential_results:
        if result:
            rule_results.append(result)

    # Calculate base weight
    total_weight = sum(r.decision_weight for r in rule_results)

    # NEW: Persona Multiplier (Requirement from Phase 7) 
    # Seniors are treated with more caution (1.5x weight)
    if intent.persona.lower() == "senior":
        total_weight *= 1.5

    # Determine final decision based on thresholds [cite: 28]
    if total_weight >= 5:
        decision = Decision.REFLECT
    elif total_weight >= 2:
        decision = Decision.WARN
    else:
        decision = Decision.ALLOW

    # Map codes to human-readable text [cite: 29]
    reasons = [REASONS[r.reason_code] for r in rule_results]

    return DecisionResult(
        decision=decision.value,
        reasons=reasons,
    )