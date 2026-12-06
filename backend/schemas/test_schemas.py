from backend.schemas.intent import IntentSchema
from backend.schemas.common import Category, Persona
from pydantic import ValidationError

def test_validation():
    print("--- Running Schema Validation Tests ---")

    # TEST 1: Valid Data (Should Pass)
    try:
        valid_data = IntentSchema(
            amount=500,
            category=Category.FOOD,
            persona=Persona.ASPIRANT,
            daily_spend_count=2,
            monthly_micro_spend_total=1500,
            monthly_income=50000,
            hourly_income=300,
            goal_active=True
        )
        print("✅ SUCCESS: Valid data accepted.")
    except ValidationError as e:
        print(f"❌ FAILURE: Valid data rejected: {e}")

    # TEST 2: Invalid Amount (Should Fail)
    try:
        IntentSchema(amount=-10, category="food", persona="senior", 
                     daily_spend_count=1, monthly_micro_spend_total=0, 
                     monthly_income=1000, hourly_income=10, goal_active=False)
    except ValidationError:
        print("✅ SUCCESS: Caught negative amount (gt=0 rule).")

    # TEST 3: Invalid Category (Should Fail)
    try:
        IntentSchema(amount=100, category="crypto", persona="senior", 
                     daily_spend_count=1, monthly_micro_spend_total=0, 
                     monthly_income=1000, hourly_income=10, goal_active=False)
    except ValidationError:
        print("✅ SUCCESS: Caught invalid category (Enum rule).")

if __name__ == "__main__":
    test_validation()