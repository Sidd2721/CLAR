import time

_CACHE = {}
_TTL = 3600  # 1 hour


def get(key: str):
    item = _CACHE.get(key)
    if not item:
        return None

    value, ts = item
    if time.time() - ts > _TTL:
        del _CACHE[key]
        return None

    return value


def set(key: str, value):
    _CACHE[key] = (value, time.time())
