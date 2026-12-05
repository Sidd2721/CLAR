def alternatives(amount: float):
    return [
        {"icon": "📚", "label": "Online lessons", "value": int(amount / 300)},
        {"icon": "🧘", "label": "Gym sessions", "value": int(amount / 500)},
        {"icon": "🍲", "label": "Home-cooked meals", "value": int(amount / 200)},
        {"icon": "⏳", "label": "Free hours", "value": round(amount / 150, 1)},
    ]
