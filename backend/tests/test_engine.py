import subprocess
import sys

import pytest

from backend.reasoning.engine import (
    ALL_CATEGORIES,
    ESSENTIAL_CATEGORIES,
    EngineContext,
    classify,
    _hours_to_work,
    _months_left,
    _rule_frequency,
    _rule_goal_alignment,
    _rule_micro_leak,
    _rule_trust_anchor,
    _rule_work_effort,
    _with_goal_delay,
)


def _canonical_ctx() -> EngineContext:
    return EngineContext(
        amount=6000,
        category="shopping",
        monthly_income=32000,
        hourly_earnings=200,
        monthly_hours=160,
        discretionary_budget=5000,
        small_spend_total=2000,
        goal_title="laptop",
        goal_target=60000,
        goal_saved=20000,
        goal_monthly=5000,
    )


def test_01_categories_and_essentials_contract():
    assert ALL_CATEGORIES == [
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
    assert ESSENTIAL_CATEGORIES == {
        "rent",
        "utilities",
        "health",
        "groceries",
        "education",
    }


def test_02_engine_imports_without_third_party_deps():
    code = (
        "import sys; "
        "from backend.reasoning import engine; "
        "assert 'pydantic' not in sys.modules; "
        "assert 'sqlalchemy' not in sys.modules"
    )
    proc = subprocess.run(
        [sys.executable, "-c", code],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr


def test_03_frequency_skipped_for_essential():
    ctx = EngineContext(
        amount=5000,
        category="groceries",
        monthly_income=20000,
        similar_last_30d=5000,
        similar_count_30d=5,
    )
    assert _rule_frequency(ctx) is None


def test_04_frequency_skipped_below_two_similar():
    ctx = EngineContext(
        amount=8000,
        category="shopping",
        monthly_income=20000,
        similar_last_30d=5000,
        similar_count_30d=1,
    )
    assert _rule_frequency(ctx) is None


def test_05_frequency_weight_0_5():
    ctx = EngineContext(
        amount=2000,
        category="shopping",
        monthly_income=20000,
        similar_last_30d=2000,
        similar_count_30d=2,
    )
    res = _rule_frequency(ctx)
    assert res is not None
    assert res.rule_id == "frequency"
    assert res.weight == 0.5


def test_06_frequency_weight_1_0():
    ctx = EngineContext(
        amount=4000,
        category="shopping",
        monthly_income=20000,
        similar_last_30d=3000,
        similar_count_30d=3,
    )
    res = _rule_frequency(ctx)
    assert res is not None
    assert res.rule_id == "frequency"
    assert res.weight == 1.0


def test_07_frequency_without_income():
    assert (
        _rule_frequency(EngineContext(amount=500, category="food", similar_count_30d=3))
        is None
    )
    res = _rule_frequency(
        EngineContext(amount=500, category="food", similar_count_30d=4)
    )
    assert res is not None
    assert res.weight == 0.5


def test_08_micro_leak_skip_conditions():
    assert (
        _rule_micro_leak(
            EngineContext(amount=500, category="utilities", small_spend_total=6000)
        )
        is None
    )
    assert _rule_micro_leak(EngineContext(amount=500, category="food")) is None


def test_09_micro_leak_weight_0_5():
    res = _rule_micro_leak(
        EngineContext(amount=500, category="food", small_spend_total=2000)
    )
    assert res is not None
    assert res.rule_id == "micro_leak"
    assert res.weight == 0.5


def test_10_micro_leak_weight_1_0():
    res = _rule_micro_leak(
        EngineContext(amount=500, category="food", spends_per_day=200)
    )
    assert res is not None
    assert res.rule_id == "micro_leak"
    assert res.weight == 1.0


def test_11_work_effort_skip_when_income_unknown():
    assert _hours_to_work(1000, None, None) is None
    assert _rule_work_effort(EngineContext(amount=1000)) is None


def test_12_work_effort_weight_0_5_and_monthly_fallback():
    # 32000 / 160 = 200/hr -> 2000 / 200 = 10h (>= 8h) -> weight 0.5
    ctx = EngineContext(amount=2000, monthly_income=32000, monthly_hours=160)
    res = _rule_work_effort(ctx)
    assert res is not None
    assert res.rule_id == "work_effort"
    assert res.weight == 0.5


def test_13_work_effort_weight_1_0():
    ctx = EngineContext(amount=8000, hourly_earnings=200, monthly_income=32000)
    res = _rule_work_effort(ctx)
    assert res is not None
    assert res.weight == 1.0


def test_14_goal_alignment_skipped_for_essential():
    ctx = EngineContext(
        amount=6000,
        category="health",
        discretionary_budget=1000,
        goal_target=60000,
        goal_saved=20000,
        goal_monthly=2000,
    )
    assert _rule_goal_alignment(ctx) == []


def test_15_goal_alignment_budget_weights():
    r_half = _rule_goal_alignment(
        EngineContext(amount=5000, category="shopping", discretionary_budget=5000)
    )
    assert len(r_half) == 1 and r_half[0].weight == 0.5

    r_full = _rule_goal_alignment(
        EngineContext(amount=10000, category="shopping", discretionary_budget=5000)
    )
    assert len(r_full) == 1 and r_full[0].weight == 1.0


def test_16_goal_alignment_delay_weights():
    assert _months_left(60000, 20000, 5000) == 8.0
    calc = _with_goal_delay(6000, 60000, 20000, 5000)
    assert calc is not None
    assert round(calc[2], 1) == 1.2

    r_half = _rule_goal_alignment(
        EngineContext(
            amount=2500,
            category="shopping",
            goal_target=60000,
            goal_saved=20000,
            goal_monthly=5000,
        )
    )
    assert len(r_half) == 1 and r_half[0].weight == 0.5

    r_full = _rule_goal_alignment(
        EngineContext(
            amount=10000,
            category="shopping",
            goal_target=60000,
            goal_saved=20000,
            goal_monthly=5000,
        )
    )
    assert len(r_full) == 1 and r_full[0].weight == 1.0


def test_17_goal_alignment_both_budget_and_goal_fire():
    reasons = _rule_goal_alignment(_canonical_ctx())
    assert len(reasons) == 2
    assert all(r.rule_id == "goal_check" for r in reasons)
    assert sum(r.weight for r in reasons) == 1.0


def test_18_trust_anchor_threshold_and_zero_weight():
    assert _rule_trust_anchor(EngineContext(amount=499)) is None
    res = _rule_trust_anchor(EngineContext(amount=500))
    assert res is not None
    assert res.rule_id == "trust_anchor"
    assert res.weight == 0.0
    assert "never changes verdict" in res.sentence.lower()


def test_19_verdict_bands_allow_warn_reflect():
    allow_res = classify(EngineContext(amount=1000, hourly_earnings=500, monthly_income=50000))
    assert allow_res.score < 1.0
    assert allow_res.verdict == "ALLOW"

    warn_res = classify(
        EngineContext(
            amount=6000,
            category="shopping",
            monthly_income=32000,
            hourly_earnings=200,
            goal_target=60000,
            goal_saved=20000,
            goal_monthly=5000,
        )
    )
    assert 1.0 <= warn_res.score < 2.0
    assert warn_res.verdict == "WARN"

    reflect_res = classify(_canonical_ctx())
    assert reflect_res.score >= 2.0
    assert reflect_res.verdict == "REFLECT"


def test_20_essential_rent_caps_reflect_to_warn():
    heavy_rent = EngineContext(
        amount=6000,
        category="rent",
        monthly_income=10000,
        hourly_earnings=100,
        discretionary_budget=1000,
        small_spend_total=6000,
        goal_target=60000,
        goal_saved=20000,
        goal_monthly=2000,
    )
    res = classify(heavy_rent)
    assert res.verdict == "WARN"
    assert "essential expense" in res.sentence.lower()
    assert "spend on essentials with confidence" in res.sentence.lower()


def test_21_is_essential_flag_caps_reflect_to_warn():
    ctx = EngineContext(
        amount=6000,
        category="shopping",
        is_essential=True,
        monthly_income=10000,
        hourly_earnings=100,
    )
    res = classify(ctx)
    assert res.verdict == "WARN"
    assert "essential expense" in res.sentence.lower()


def test_22_canonical_example_exact_numbers():
    res = classify(_canonical_ctx())
    assert res.verdict == "REFLECT"
    assert res.score == 2.0
    assert res.awareness["hours"] == 30.0
    assert res.awareness["income_share"] == 0.19
    assert res.alignment["budget_share"] == 1.2
    assert res.alignment["goal_months_now"] == 8.0
    assert res.alignment["goal_months_with_purchase"] == 9.2
    assert res.alignment["goal_delay_months"] == 1.2
    assert res.alternatives["gold"]["grams"] == 0.600
    assert res.alternatives["fd"]["1y"]["maturity"] == 6399.61
    assert res.alternatives["fd"]["3y"]["maturity"] == 7280.45
    assert res.alternatives["fd"]["5y"]["maturity"] == 8282.52
    trust_reasons = [r for r in res.reasons if r.rule_id == "trust_anchor"]
    assert len(trust_reasons) == 1
    assert trust_reasons[0].weight == 0.0


def test_23_guest_variant_returns_warn_consistently():
    guest_ctx = EngineContext(
        amount=6000,
        category="shopping",
        monthly_income=32000,
        hourly_earnings=200,
        monthly_hours=160,
        goal_title="laptop",
        goal_target=60000,
        goal_saved=20000,
        goal_monthly=5000,
    )
    r1 = classify(guest_ctx)
    r2 = classify(guest_ctx)
    assert r1.score == 1.0
    assert r1.verdict == "WARN"
    assert r1 == r2


def test_24_determinism_canonical_identical():
    ctx = _canonical_ctx()
    assert classify(ctx) == classify(ctx)


def test_25_unknown_inputs_safe_allow():
    res = classify(EngineContext(amount=1000))
    assert res.verdict == "ALLOW"
    assert res.score == 0.0
    assert res.awareness["hours"] is None
    assert res.awareness["income_share"] is None
    assert res.alignment["budget_share"] is None
    assert res.alignment["goal_months_now"] is None


def test_26_invalid_amount_raises_value_error():
    with pytest.raises(ValueError):
        classify(EngineContext(amount=0))
    with pytest.raises(ValueError):
        classify(EngineContext(amount=-100))
