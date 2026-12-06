# Save this as verify_logic.py
from backend.reasoning.engine import evaluate_intent
from backend.reasoning.models import SpendingIntent

def run_tests():
    # TEST 1: The "Aspirant" Impulse (Should be REFLECT)
    impulse = SpendingIntent(
        amount=6000, category="gadgets", persona="aspirant",
        daily_spend_count=6, monthly_micro_spend_total=3500,
        monthly_income=40000, hourly_income=250, goal_active=True
    )
    
    # TEST 2: The "Senior" Small Spend (ALLOW: 0 base rule weight * 1.5 senior multiplier == 0; no risk rules triggered)
    senior_spend = SpendingIntent(
        amount=500, category="grocery", persona="senior",
        daily_spend_count=3, monthly_micro_spend_total=1000,
        monthly_income=20000, hourly_income=100, goal_active=False
    )

    print(f"Test 1 (Impulse): {evaluate_intent(impulse).decision}")
    print(f"Test 2 (Senior): {evaluate_intent(senior_spend).decision}")

if __name__ == "__main__":
    run_tests()