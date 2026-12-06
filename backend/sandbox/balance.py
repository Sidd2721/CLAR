# Simple in-memory sandbox balance store
# This is intentionally non-persistent and removable

_SANDBOX_BALANCES = {}


def get_balance(user_id: str) -> float:
    return _SANDBOX_BALANCES.get(user_id, 10000.0)


def set_balance(user_id: str, amount: float) -> None:
    _SANDBOX_BALANCES[user_id] = amount
