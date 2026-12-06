from dataclasses import dataclass
from typing import List


@dataclass(frozen=True)
class SpendingIntent:
    amount: float
    category: str
    persona: str
    daily_spend_count: int
    monthly_micro_spend_total: float
    monthly_income: float
    hourly_income: float
    goal_active: bool


@dataclass(frozen=True)
class RuleResult:
    decision_weight: int
    reason_code: str


@dataclass(frozen=True)
class DecisionResult:
    decision: str
    reasons: List[str]
