from datetime import datetime

_SANDBOX_LEDGER = {}


def add_entry(user_id: str, amount: float, decision: str) -> None:
    entries = _SANDBOX_LEDGER.setdefault(user_id, [])
    entries.append(
        {
            "amount": amount,
            "decision": decision,
            "timestamp": datetime.utcnow().isoformat(),
        }
    )


def get_ledger(user_id: str) -> list:
    return _SANDBOX_LEDGER.get(user_id, [])
