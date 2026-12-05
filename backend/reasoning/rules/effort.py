def effort_check(amount: int, monthly_income: int) -> str | None:
    # Guard against zero income to prevent crash
    if monthly_income <= 0:
        return "REFLECT_HIGH_EFFORT" 
        
    hourly_income = monthly_income / (22 * 8) 
    hours = amount / hourly_income

    if hours >= 10:
        return "REFLECT_HIGH_EFFORT"
    if hours >= 5:
        return "WARN_HIGH_EFFORT"
    return None