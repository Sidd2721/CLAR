# CLAR Decision Engine

The core decision engine lives in `backend/reasoning/engine.py` and `backend/reasoning/rules/`. It is a **pure, deterministic** rule evaluator: given the same `IntentSchema`, it always returns the exact same `DecisionResult` (`decision` + `reasons`).

## The Five Rules

| # | Rule | File | Condition | Weight | Reason Code | Plain-English Reason |
|---|---|---|---|---|---|---|
| 1 | **Frequency** | `frequency.py` | `daily_spend_count >= 5` | `+2` | `FREQ_HIGH` | *"High frequency spending detected in a short time window."* |
| 2 | **Micro-Leak** | `micro_leak.py` | `monthly_micro_spend_total >= 3000` | `+2` | `MICRO_LEAK` | *"Small frequent expenses are adding up significantly."* |
| 3 | **Work Effort** | `work_effort.py` | `hourly_income > 0` and `amount / hourly_income >= 8` | `+2` | `WORK_EFFORT` | *"This spend represents a large amount of your work hours."* |
| 4 | **Goal Conflict** | `goal_check.py` | `goal_active == True` and `amount >= 0.2 * monthly_income` | `+3` | `GOAL_CONFLICT` | *"This expense conflicts with your active financial goal."* |
| 5 | **Trust Anchor** | `trust_anchor.py` | `amount >= 5000` | `+1` | `TRUST_ANCHOR` | *"This amount could grow meaningfully if saved instead."* |

## Scoring, Thresholds & Precedence

1. All five rules are evaluated independently in order: `frequency`, `micro_leak`, `work_effort`, `goal_check`, `trust_anchor`.
2. `total_weight` is the sum of `decision_weight` across all triggered rules (maximum possible weight: `2 + 2 + 2 + 3 + 1 = 10`).
3. **Verdict Thresholds** (highest severity wins):
   - `total_weight >= 5` -> **`REFLECT`**
   - `total_weight >= 2` -> **`WARN`**
   - `total_weight < 2` -> **`ALLOW`**
4. `reasons` preserves the rule evaluation order for every rule that triggered.

## Senior-Multiplier Removal Note

- **Date:** `2026-12-06`
- **Change:** Removed the `1.5x` weight multiplier previously applied when `persona == "senior"` in `backend/reasoning/engine.py`.
- **Reason:** Personas (`aspirant`, `family`, `senior`) are **presentation-only** (UI framing and tone) and must never alter deterministic decision thresholds or verdicts.
- **Note for tests:** `backend/tests/test_engine.py::TestDecisionEngine::test_senior_persona_multiplier_1_5x` still asserts the legacy `1.5x` behavior and should be updated by the backend test owner to assert persona-invariance (`WARN` across all three personas).
