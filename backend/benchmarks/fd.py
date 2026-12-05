def fd_benchmark(amount: float):
    annual_rate = 0.065  # 6.5%
    yearly_return = amount * annual_rate

    return {
        "type": "FD",
        "amount": amount,
        "annual_rate": annual_rate,
        "yearly_return": round(yearly_return, 2),
        "meaning": "Safe, low-risk capital preservation"
    }
