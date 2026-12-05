def gold_benchmark(amount: float):
    annual_rate = 0.08  # historical average
    yearly_return = amount * annual_rate

    return {
        "type": "GOLD",
        "amount": amount,
        "annual_rate": annual_rate,
        "yearly_return": round(yearly_return, 2),
        "meaning": "Long-term value hedge against inflation"
    }
