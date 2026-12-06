import pytest

from backend.reasoning.engine import evaluate_intent
from backend.reasoning.models import SpendingIntent
from backend.reasoning.rules.frequency import frequency_rule
from backend.reasoning.rules.micro_leak import micro_leak_rule
from backend.reasoning.rules.work_effort import work_effort_rule
from backend.reasoning.rules.goal_check import goal_check_rule
from backend.reasoning.rules.trust_anchor import trust_anchor_rule


class TestIndividualRules:
    def test_frequency_rule_below_threshold(self):
        assert frequency_rule(0) is None
        assert frequency_rule(4) is None

    def test_frequency_rule_at_and_above_threshold(self):
        res = frequency_rule(5)
        assert res is not None
        assert res.decision_weight == 2
        assert res.reason_code == "FREQ_HIGH"

    def test_micro_leak_rule_threshold(self):
        assert micro_leak_rule(2999.99) is None
        res = micro_leak_rule(3000)
        assert res is not None
        assert res.decision_weight == 2
        assert res.reason_code == "MICRO_LEAK"

    def test_work_effort_rule_threshold(self):
        # 8 hours * 200/hr = 1600
        assert work_effort_rule(1599, 200) is None
        res = work_effort_rule(1600, 200)
        assert res is not None
        assert res.decision_weight == 2
        assert res.reason_code == "WORK_EFFORT"

    def test_work_effort_rule_zero_hourly_income_safe(self):
        assert work_effort_rule(1000, 0) is None
        assert work_effort_rule(1000, -50) is None

    def test_goal_check_rule_inactive_goal(self):
        assert goal_check_rule(False, 50000, 10000) is None

    def test_goal_check_rule_active_goal_threshold(self):
        # 20% of 30000 = 6000
        assert goal_check_rule(True, 5999, 30000) is None
        res = goal_check_rule(True, 6000, 30000)
        assert res is not None
        assert res.decision_weight == 3
        assert res.reason_code == "GOAL_CONFLICT"

    def test_trust_anchor_rule_threshold(self):
        assert trust_anchor_rule(4999) is None
        res = trust_anchor_rule(5000)
        assert res is not None
        assert res.decision_weight == 1
        assert res.reason_code == "TRUST_ANCHOR"


class TestDecisionEngine:
    def test_allow_decision_no_rules_triggered(self):
        intent = SpendingIntent(
            amount=300,
            category="food",
            persona="aspirant",
            daily_spend_count=1,
            monthly_micro_spend_total=500,
            monthly_income=40000,
            hourly_income=250,
            goal_active=True,
        )
        result = evaluate_intent(intent)
        assert result.decision == "ALLOW"
        assert result.reasons == []

    def test_warn_decision_single_rule_weight_2(self):
        intent = SpendingIntent(
            amount=300,
            category="food",
            persona="aspirant",
            daily_spend_count=5,  # +2
            monthly_micro_spend_total=500,
            monthly_income=40000,
            hourly_income=250,
            goal_active=False,
        )
        result = evaluate_intent(intent)
        assert result.decision == "WARN"
        assert len(result.reasons) == 1

    def test_reflect_decision_multiple_rules(self):
        intent = SpendingIntent(
            amount=8000,  # work_effort (+2), goal_check (+3), trust_anchor (+1)
            category="shopping",
            persona="aspirant",
            daily_spend_count=6,  # +2
            monthly_micro_spend_total=3500,  # +2
            monthly_income=30000,
            hourly_income=200,
            goal_active=True,
        )
        result = evaluate_intent(intent)
        assert result.decision == "REFLECT"
        assert len(result.reasons) == 5

    def test_persona_does_not_alter_decision(self):
        # Personas are presentation-only and must produce identical decisions.
        base_kwargs = dict(
            amount=200,
            category="food",
            daily_spend_count=5,  # +2
            monthly_micro_spend_total=3500,  # +2
            monthly_income=40000,
            hourly_income=250,
            goal_active=False,
        )
        aspirant_res = evaluate_intent(SpendingIntent(persona="aspirant", **base_kwargs))
        family_res = evaluate_intent(SpendingIntent(persona="family", **base_kwargs))
        senior_res = evaluate_intent(SpendingIntent(persona="senior", **base_kwargs))

        assert aspirant_res.decision == "WARN"
        assert family_res.decision == "WARN"
        assert senior_res.decision == "WARN"
        assert aspirant_res.reasons == family_res.reasons == senior_res.reasons

    def test_determinism_same_input_same_output(self):
        intent = SpendingIntent(
            amount=2500,
            category="entertainment",
            persona="family",
            daily_spend_count=3,
            monthly_micro_spend_total=3200,
            monthly_income=50000,
            hourly_income=300,
            goal_active=True,
        )
        first = evaluate_intent(intent)
        for _ in range(5):
            again = evaluate_intent(intent)
            assert again.decision == first.decision
            assert again.reasons == first.reasons
