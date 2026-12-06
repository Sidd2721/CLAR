"""Pure deterministic reasoning engine for CLAR.

Imports only Python stdlib/dataclasses at module level so the engine has
zero third-party, network, clock, or filesystem dependencies.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional

ALL_CATEGORIES: List[str] = [
    "food",
    "shopping",
    "travel",
    "entertainment",
    "utilities",
    "transport",
    "health",
    "other",
    "rent",
    "groceries",
    "education",
]

ESSENTIAL_CATEGORIES = {"rent", "utilities", "health", "groceries", "education"}

_GOLD_INR_PER_GRAM = 10000.0
_FD_ANNUAL_RATE = 0.065
_FD_COMPOUNDING_PER_YEAR = 4


@dataclass(frozen=True)
class Reason:
    rule_id: str
    weight: float
    sentence: str


@dataclass(frozen=True)
class EngineContext:
    amount: float
    category: str = "other"
    is_essential: bool = False
    monthly_income: Optional[float] = None
    hourly_earnings: Optional[float] = None
    monthly_hours: float = 160.0
    discretionary_budget: Optional[float] = None
    essential_expenses: Optional[float] = None
    spends_per_day: Optional[float] = None
    small_spend_total: Optional[float] = None
    similar_last_30d: float = 0.0
    similar_count_30d: int = 0
    goal_title: Optional[str] = None
    goal_target: Optional[float] = None
    goal_saved: Optional[float] = None
    goal_monthly: Optional[float] = None


@dataclass(frozen=True)
class EngineResult:
    verdict: str
    score: float
    reasons: List[Reason]
    sentence: str
    awareness: Dict[str, Any]
    alignment: Dict[str, Any]
    alternatives: Dict[str, Any]


def _is_essential_ctx(ctx: EngineContext) -> bool:
    cat = (ctx.category or "other").strip().lower()
    return bool(ctx.is_essential) or (cat in ESSENTIAL_CATEGORIES)


def _hours_to_work(
    amount: float,
    hourly_earnings: Optional[float],
    monthly_income: Optional[float],
    monthly_hours: float = 160.0,
) -> Optional[float]:
    if hourly_earnings is not None and hourly_earnings > 0:
        return amount / hourly_earnings
    if monthly_income is not None and monthly_income > 0 and monthly_hours > 0:
        return amount / (monthly_income / monthly_hours)
    return None


def _months_left(
    goal_target: Optional[float],
    goal_saved: Optional[float],
    goal_monthly: Optional[float],
) -> Optional[float]:
    if goal_target is None or goal_target <= 0:
        return None
    if goal_monthly is None or goal_monthly <= 0:
        return None
    saved = max(0.0, goal_saved or 0.0)
    return max(0.0, (goal_target - saved) / goal_monthly)


def _with_goal_delay(
    amount: float,
    goal_target: Optional[float],
    goal_saved: Optional[float],
    goal_monthly: Optional[float],
) -> Optional[tuple[float, float, float]]:
    now = _months_left(goal_target, goal_saved, goal_monthly)
    if now is None or goal_monthly is None or goal_monthly <= 0:
        return None
    saved = max(0.0, goal_saved or 0.0)
    with_purchase = max(0.0, (goal_target - saved + amount) / goal_monthly)  # type: ignore[operator]
    delay = max(0.0, with_purchase - now)
    return now, with_purchase, delay


def _rule_frequency(ctx: EngineContext) -> Optional[Reason]:
    if _is_essential_ctx(ctx):
        return None
    count = ctx.similar_count_30d or 0
    if count < 2:
        return None
    income = ctx.monthly_income
    if income is not None and income > 0:
        total_with = (ctx.similar_last_30d or 0.0) + ctx.amount
        share = total_with / income
        if share >= 0.30:
            return Reason(
                rule_id="frequency",
                weight=1.0,
                sentence=(
                    f"{count} similar spends plus this purchase reach "
                    f"{share * 100:.1f}% of monthly income."
                ),
            )
        if share >= 0.15:
            return Reason(
                rule_id="frequency",
                weight=0.5,
                sentence=(
                    f"{count} similar spends plus this purchase reach "
                    f"{share * 100:.1f}% of monthly income."
                ),
            )
        return None
    if count >= 4:
        return Reason(
            rule_id="frequency",
            weight=0.5,
            sentence=f"You have made {count} similar purchases in the last 30 days.",
        )
    return None


def _rule_micro_leak(ctx: EngineContext) -> Optional[Reason]:
    if _is_essential_ctx(ctx):
        return None
    monthly_total = 0.0
    if ctx.small_spend_total is not None and ctx.small_spend_total > 0:
        monthly_total = ctx.small_spend_total
    elif ctx.spends_per_day is not None and ctx.spends_per_day > 0:
        monthly_total = ctx.spends_per_day * 30.0
    if monthly_total <= 0:
        return None
    annual = monthly_total * 12.0
    if annual >= 60000.0:
        return Reason(
            rule_id="micro_leak",
            weight=1.0,
            sentence=f"Small recurring spends total ₹{annual:,.0f}/yr.",
        )
    if annual >= 24000.0:
        return Reason(
            rule_id="micro_leak",
            weight=0.5,
            sentence=f"Small recurring spends total ₹{annual:,.0f}/yr.",
        )
    return None


def _rule_work_effort(ctx: EngineContext) -> Optional[Reason]:
    hours = _hours_to_work(
        ctx.amount,
        ctx.hourly_earnings,
        ctx.monthly_income,
        ctx.monthly_hours,
    )
    if hours is None:
        return None
    income_share = (
        ctx.amount / ctx.monthly_income
        if ctx.monthly_income is not None and ctx.monthly_income > 0
        else 0.0
    )
    if hours >= 40.0 or income_share >= 0.50:
        return Reason(
            rule_id="work_effort",
            weight=1.0,
            sentence=f"Costs {hours:.1f} hours of your work.",
        )
    if hours >= 8.0 or income_share >= 0.10:
        return Reason(
            rule_id="work_effort",
            weight=0.5,
            sentence=f"Costs {hours:.1f} hours of your work.",
        )
    return None


def _rule_goal_alignment(ctx: EngineContext) -> List[Reason]:
    if _is_essential_ctx(ctx):
        return []
    reasons: List[Reason] = []
    if ctx.discretionary_budget is not None and ctx.discretionary_budget > 0:
        share = ctx.amount / ctx.discretionary_budget
        if share >= 2.0:
            reasons.append(
                Reason(
                    rule_id="goal_check",
                    weight=1.0,
                    sentence=f"Takes {share:.1f}x your discretionary budget.",
                )
            )
        elif share >= 1.0:
            reasons.append(
                Reason(
                    rule_id="goal_check",
                    weight=0.5,
                    sentence=f"Takes {share:.1f}x your discretionary budget.",
                )
            )
    goal_calc = _with_goal_delay(
        ctx.amount,
        ctx.goal_target,
        ctx.goal_saved,
        ctx.goal_monthly,
    )
    if goal_calc is not None:
        now, with_purchase, delay = goal_calc
        label = ctx.goal_title or "your goal"
        if delay >= 2.0:
            reasons.append(
                Reason(
                    rule_id="goal_check",
                    weight=1.0,
                    sentence=(
                        f"Delays {label} from {now:.1f} to {with_purchase:.1f} "
                        f"months (+{delay:.1f} months)."
                    ),
                )
            )
        elif delay >= 0.5:
            reasons.append(
                Reason(
                    rule_id="goal_check",
                    weight=0.5,
                    sentence=(
                        f"Delays {label} from {now:.1f} to {with_purchase:.1f} "
                        f"months (+{delay:.1f} months)."
                    ),
                )
            )
    return reasons


def _fd_maturity(amount: float, years: int) -> float:
    quarters = years * _FD_COMPOUNDING_PER_YEAR
    return round(amount * (1.0 + _FD_ANNUAL_RATE / _FD_COMPOUNDING_PER_YEAR) ** quarters, 2)


def _rule_trust_anchor(ctx: EngineContext) -> Optional[Reason]:
    if ctx.amount < 500.0:
        return None
    grams = round(ctx.amount / _GOLD_INR_PER_GRAM, 3)
    fd_3y = _fd_maturity(ctx.amount, 3)
    return Reason(
        rule_id="trust_anchor",
        weight=0.0,
        sentence=(
            f"Reference only (never changes verdict): equals {grams:.3f} g gold "
            f"or ₹{fd_3y:,.2f} in a 3y FD at 6.5% p.a."
        ),
    )


def classify(ctx: EngineContext) -> EngineResult:
    if ctx.amount <= 0:
        raise ValueError("amount must be greater than 0")

    essential = _is_essential_ctx(ctx)
    reasons: List[Reason] = []

    for maybe_reason in (
        _rule_frequency(ctx),
        _rule_micro_leak(ctx),
        _rule_work_effort(ctx),
    ):
        if maybe_reason is not None:
            reasons.append(maybe_reason)

    reasons.extend(_rule_goal_alignment(ctx))

    trust = _rule_trust_anchor(ctx)
    if trust is not None:
        reasons.append(trust)

    score = round(sum(r.weight for r in reasons), 4)
    if score < 1.0:
        verdict = "ALLOW"
    elif score < 2.0:
        verdict = "WARN"
    else:
        verdict = "REFLECT"

    if essential and verdict == "REFLECT":
        verdict = "WARN"

    hours = _hours_to_work(
        ctx.amount,
        ctx.hourly_earnings,
        ctx.monthly_income,
        ctx.monthly_hours,
    )
    income_share = (
        ctx.amount / ctx.monthly_income
        if ctx.monthly_income is not None and ctx.monthly_income > 0
        else None
    )
    budget_share = (
        ctx.amount / ctx.discretionary_budget
        if ctx.discretionary_budget is not None and ctx.discretionary_budget > 0
        else None
    )
    goal_calc = _with_goal_delay(
        ctx.amount,
        ctx.goal_target,
        ctx.goal_saved,
        ctx.goal_monthly,
    )

    if essential:
        sentence = (
            f"Essential expense of ₹{ctx.amount:,.2f}: spend on essentials with confidence "
            f"while keeping your budget in mind."
        )
    elif verdict == "ALLOW":
        sentence = f"Looks fine: ₹{ctx.amount:,.2f} fits within your current numbers."
    elif verdict == "WARN":
        sentence = f"Think twice: ₹{ctx.amount:,.2f} carries a noticeable trade-off."
    else:
        sentence = f"Pause and reconsider: ₹{ctx.amount:,.2f} has a heavy impact on your numbers."

    awareness = {
        "amount": round(ctx.amount, 2),
        "hours": round(hours, 1) if hours is not None else None,
        "days_of_work": round(hours / 8.0, 1) if hours is not None else None,
        "income_share": round(income_share, 2) if income_share is not None else None,
    }
    alignment = {
        "budget_share": round(budget_share, 1) if budget_share is not None else None,
        "goal_title": ctx.goal_title,
        "goal_months_now": round(goal_calc[0], 1) if goal_calc is not None else None,
        "goal_months_with_purchase": round(goal_calc[1], 1) if goal_calc is not None else None,
        "goal_delay_months": round(goal_calc[2], 1) if goal_calc is not None else None,
    }
    alternatives = {
        "gold": {
            "grams": round(ctx.amount / _GOLD_INR_PER_GRAM, 3),
            "freshness": "illustrative",
        },
        "fd": {
            "1y": {"rate": _FD_ANNUAL_RATE, "maturity": _fd_maturity(ctx.amount, 1)},
            "3y": {"rate": _FD_ANNUAL_RATE, "maturity": _fd_maturity(ctx.amount, 3)},
            "5y": {"rate": _FD_ANNUAL_RATE, "maturity": _fd_maturity(ctx.amount, 5)},
            "freshness": "illustrative",
        },
    }

    return EngineResult(
        verdict=verdict,
        score=score,
        reasons=reasons,
        sentence=sentence,
        awareness=awareness,
        alignment=alignment,
        alternatives=alternatives,
    )


def evaluate_intent(intent: Any) -> Any:
    """Backward-compatible entrypoint for existing FastAPI routers."""
    from backend.reasoning.decision import Decision
    from backend.reasoning.models import DecisionResult
    from backend.reasoning.reason_codes import REASONS
    from backend.reasoning.rules.frequency import frequency_rule
    from backend.reasoning.rules.goal_check import goal_check_rule
    from backend.reasoning.rules.micro_leak import micro_leak_rule
    from backend.reasoning.rules.trust_anchor import trust_anchor_rule
    from backend.reasoning.rules.work_effort import work_effort_rule

    rule_results = []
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

    total_weight = sum(r.decision_weight for r in rule_results)

    # Persona multiplier removed on 2026-12-06: personas are presentation-only
    # and must never alter deterministic decision thresholds or outcomes.

    if total_weight >= 5:
        decision = Decision.REFLECT
    elif total_weight >= 2:
        decision = Decision.WARN
    else:
        decision = Decision.ALLOW

    reasons = [REASONS[r.reason_code] for r in rule_results]

    return DecisionResult(
        decision=decision.value,
        reasons=reasons,
    )
