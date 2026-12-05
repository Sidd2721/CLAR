def calculate_time_cost(amount: float, hourly_income: float):
    if hourly_income <= 0:
        return None

    hours = round(amount / hourly_income, 2)

    return {
        "hours": hours,
        "label": f"{hours} hours of your work"
    }
