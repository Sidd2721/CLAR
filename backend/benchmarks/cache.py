"""Shared benchmark cache backed by `benchmark_cache` table with safe memory fallback."""

from __future__ import annotations

import json
import logging
import threading
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Callable

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from backend.db.session import SessionLocal

logger = logging.getLogger(__name__)

_DEFAULT_TTL_SECONDS = 3600

_LOCKS_GUARD = threading.Lock()
_KEY_LOCKS: dict[str, threading.Lock] = {}

_MEMORY_LOCK = threading.Lock()
_MEMORY_CACHE: dict[str, dict[str, Any]] = {}

_BACKEND_STATUS_LOCK = threading.Lock()
_CACHE_BACKEND = "db"


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _to_utc(dt: datetime | str) -> datetime:
    if isinstance(dt, str):
        parsed = datetime.fromisoformat(dt.replace("Z", "+00:00"))
    else:
        parsed = dt
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _iso_utc(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return _to_utc(dt).strftime("%Y-%m-%dT%H:%M:%SZ")


def _get_key_lock(key: str) -> threading.Lock:
    with _LOCKS_GUARD:
        lock = _KEY_LOCKS.get(key)
        if lock is None:
            lock = threading.Lock()
            _KEY_LOCKS[key] = lock
        return lock


def _set_backend_status(status: str) -> None:
    global _CACHE_BACKEND
    with _BACKEND_STATUS_LOCK:
        _CACHE_BACKEND = status


def get_cache_backend_status() -> str:
    with _BACKEND_STATUS_LOCK:
        return _CACHE_BACKEND


class _DecimalEncoder(json.JSONEncoder):
    def default(self, obj: Any) -> Any:
        if isinstance(obj, Decimal):
            return {"__decimal__": str(obj)}
        return super().default(obj)


def _decimal_object_hook(obj: dict[str, Any]) -> Any:
    if "__decimal__" in obj and len(obj) == 1:
        return Decimal(obj["__decimal__"])
    return obj


def _serialize(value: Any) -> str:
    return json.dumps(value, cls=_DecimalEncoder)


def _deserialize(raw: str) -> Any:
    return json.loads(raw, object_hook=_decimal_object_hook, parse_float=Decimal)


def _read_db_entry(key: str) -> tuple[bool, dict[str, Any] | None]:
    """Return (db_ok, entry_or_none). Never creates tables."""
    db = SessionLocal()
    try:
        row = db.execute(
            text(
                "SELECT value, fetched_at, expires_at "
                "FROM benchmark_cache WHERE key = :key"
            ),
            {"key": key},
        ).fetchone()
        _set_backend_status("db")
        if row is None:
            return True, None
        raw_val, fetched_at, expires_at = row[0], row[1], row[2]
        if isinstance(raw_val, str):
            val = _deserialize(raw_val)
        else:
            # psycopg2 auto-decodes JSON columns; re-normalize {"__decimal__": ...} and floats
            val = _deserialize(json.dumps(raw_val))
        return True, {
            "value": val,
            "fetched_at": _to_utc(fetched_at),
            "expires_at": _to_utc(expires_at),
        }
    except SQLAlchemyError as exc:
        _set_backend_status("memory_fallback")
        logger.debug("benchmark_cache DB read unavailable (%s); using memory fallback", type(exc).__name__)
        return False, None
    except Exception as exc:
        _set_backend_status("memory_fallback")
        logger.debug("benchmark_cache DB read error (%s); using memory fallback", type(exc).__name__)
        return False, None
    finally:
        db.close()


def _write_db_entry(
    key: str,
    value: Any,
    fetched_at: datetime,
    expires_at: datetime,
    *,
    source: str = "benchmark",
) -> bool:
    """Persist entry in `benchmark_cache` if available. Returns True if DB succeeded."""
    db = SessionLocal()
    payload = _serialize(value)
    resolved_source = source or "benchmark"
    try:
        updated = db.execute(
            text(
                "UPDATE benchmark_cache "
                "SET source = :source, value = CAST(:value AS json), "
                "fetched_at = :fetched_at, expires_at = :expires_at "
                "WHERE key = :key"
            ),
            {
                "key": key,
                "source": resolved_source,
                "value": payload,
                "fetched_at": fetched_at,
                "expires_at": expires_at,
            },
        )
        if updated.rowcount == 0:
            db.execute(
                text(
                    "INSERT INTO benchmark_cache (id, source, key, value, fetched_at, expires_at) "
                    "VALUES (:id, :source, :key, CAST(:value AS json), :fetched_at, :expires_at)"
                ),
                {
                    "id": str(uuid.uuid4()),
                    "source": resolved_source,
                    "key": key,
                    "value": payload,
                    "fetched_at": fetched_at,
                    "expires_at": expires_at,
                },
            )
        db.commit()
        _set_backend_status("db")
        return True
    except SQLAlchemyError as exc:
        db.rollback()
        _set_backend_status("memory_fallback")
        logger.debug("benchmark_cache DB write unavailable (%s); using memory fallback", type(exc).__name__)
        return False
    except Exception as exc:
        db.rollback()
        _set_backend_status("memory_fallback")
        logger.debug("benchmark_cache DB write error (%s); using memory fallback", type(exc).__name__)
        return False
    finally:
        db.close()


def _read_entry(key: str) -> dict[str, Any] | None:
    db_ok, entry = _read_db_entry(key)
    if db_ok and entry is not None:
        return entry
    with _MEMORY_LOCK:
        mem = _MEMORY_CACHE.get(key)
        if mem is None:
            return None
        return {
            "value": _deserialize(mem["payload"]),
            "fetched_at": mem["fetched_at"],
            "expires_at": mem["expires_at"],
        }


def _write_entry(
    key: str,
    value: Any,
    fetched_at: datetime,
    expires_at: datetime,
    *,
    source: str = "benchmark",
) -> None:
    _write_db_entry(key, value, fetched_at, expires_at, source=source)
    with _MEMORY_LOCK:
        _MEMORY_CACHE[key] = {
            "payload": _serialize(value),
            "fetched_at": fetched_at,
            "expires_at": expires_at,
        }


def _build_response(
    *,
    value: Any,
    unit: str,
    source: str,
    source_url: str,
    fetched_at: datetime | None,
    cache_state: str,
    extra: dict[str, Any] | None = None,
    error: str | None = None,
) -> dict[str, Any]:
    resp: dict[str, Any] = {
        "value": value,
        "unit": unit,
        "source": source,
        "source_url": source_url,
        "fetched_at": _iso_utc(fetched_at),
        "cache_state": cache_state,
    }
    if extra:
        resp.update(extra)
    if error is not None:
        resp["error"] = error
    return resp


def get_or_fetch(
    key: str,
    ttl_seconds: int,
    fetcher: Callable[[], Any],
    *,
    source: str = "",
    source_url: str = "",
    unit: str = "",
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Return cached value if fresh, otherwise single-flight refresh via `fetcher`.
    On refresh failure, returns last saved value with its original `fetched_at`
    and `cache_state="stale"` (or `"unavailable"` if no saved entry exists).
    """
    now = _utcnow()
    entry = _read_entry(key)
    if entry is not None and now < entry["expires_at"]:
        return _build_response(
            value=entry["value"],
            unit=unit,
            source=source,
            source_url=source_url,
            fetched_at=entry["fetched_at"],
            cache_state="cached",
            extra=extra,
        )

    lock = _get_key_lock(key)
    with lock:
        # Re-check after acquiring per-key lock (single-flight)
        now = _utcnow()
        entry = _read_entry(key)
        if entry is not None and now < entry["expires_at"]:
            return _build_response(
                value=entry["value"],
                unit=unit,
                source=source,
                source_url=source_url,
                fetched_at=entry["fetched_at"],
                cache_state="cached",
                extra=extra,
            )

        try:
            fresh_value = fetcher()
            if fresh_value is None:
                raise ValueError("Provider returned None")
            fetched_at = _utcnow()
            expires_at = fetched_at + timedelta(seconds=ttl_seconds)
            _write_entry(key, fresh_value, fetched_at, expires_at, source=source or "benchmark")
            return _build_response(
                value=fresh_value,
                unit=unit,
                source=source,
                source_url=source_url,
                fetched_at=fetched_at,
                cache_state="fresh",
                extra=extra,
            )
        except Exception as exc:
            safe_err = f"{type(exc).__name__}: {exc}"
            logger.warning("Cache refresh failed for key '%s': %s", key, type(exc).__name__)
            if entry is not None:
                return _build_response(
                    value=entry["value"],
                    unit=unit,
                    source=source,
                    source_url=source_url,
                    fetched_at=entry["fetched_at"],
                    cache_state="stale",
                    extra=extra,
                    error=safe_err,
                )
            return _build_response(
                value=None,
                unit=unit,
                source=source,
                source_url=source_url,
                fetched_at=None,
                cache_state="unavailable",
                extra=extra,
                error=safe_err,
            )


def get_cache_status(keys: list[str] | None = None) -> dict[str, Any]:
    """Return cache backend status and per-key freshness metadata."""
    now = _utcnow()
    entries: dict[str, dict[str, Any]] = {}

    if keys is None:
        with _MEMORY_LOCK:
            target_keys = list(_MEMORY_CACHE.keys())
    else:
        target_keys = list(keys)

    for key in target_keys:
        entry = _read_entry(key)
        if entry is None:
            entries[key] = {
                "fetched_at": None,
                "expires_at": None,
                "cache_state": "unavailable",
                "ttl_remaining_seconds": 0,
            }
        else:
            remaining = int((entry["expires_at"] - now).total_seconds())
            state = "cached" if remaining > 0 else "stale"
            entries[key] = {
                "fetched_at": _iso_utc(entry["fetched_at"]),
                "expires_at": _iso_utc(entry["expires_at"]),
                "cache_state": state,
                "ttl_remaining_seconds": max(0, remaining),
            }

    return {
        "backend": get_cache_backend_status(),
        "entries": entries,
    }


def clear_cache(key: str | None = None) -> None:
    """Clear memory cache (and DB cache rows if available) for a key or all keys."""
    with _MEMORY_LOCK:
        if key is None:
            _MEMORY_CACHE.clear()
        else:
            _MEMORY_CACHE.pop(key, None)

    db = SessionLocal()
    try:
        if key is None:
            db.execute(text("DELETE FROM benchmark_cache"))
        else:
            db.execute(text("DELETE FROM benchmark_cache WHERE key = :key"), {"key": key})
        db.commit()
    except SQLAlchemyError:
        db.rollback()
    except Exception:
        db.rollback()
    finally:
        db.close()


def get(key: str) -> Any:
    """Legacy-compatible cache getter; returns value if unexpired, else None."""
    entry = _read_entry(key)
    if entry is None:
        return None
    if _utcnow() >= entry["expires_at"]:
        return None
    return entry["value"]


def set(key: str, value: Any, ttl_seconds: int = _DEFAULT_TTL_SECONDS) -> None:
    """Legacy-compatible cache setter."""
    now = _utcnow()
    _write_entry(key, value, now, now + timedelta(seconds=ttl_seconds))
