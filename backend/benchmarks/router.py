from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Body, HTTPException, Query
from pydantic import BaseModel, Field

from backend.benchmarks.alternatives import alternatives
from backend.benchmarks.cache import get_cache_status
from backend.benchmarks.fd import fd_benchmark
from backend.benchmarks.festivals import festival_context, get_festivals_benchmark
from backend.benchmarks.gold import gold_benchmark
from backend.benchmarks.providers.frankfurter import is_frankfurter_enabled
from backend.benchmarks.providers.mfapi import is_mfapi_enabled
from backend.benchmarks.time_cost import calculate_time_cost

router = APIRouter(prefix="/benchmarks", tags=["Benchmarks"])


class TimeCostRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    hourly_income: Decimal = Field(Decimal("0"), ge=0)


class TimeCostDetail(BaseModel):
    hours: Decimal
    label: str


class TimeCostResponse(BaseModel):
    hours: Decimal | None = None
    label: str | None = None
    message: str | None = None
    time_cost: TimeCostDetail | None = None
    value: Decimal | None = None
    unit: str = "hours"
    source: str = "user-input"
    source_url: str = ""
    fetched_at: str | None = None
    cache_state: str = "fresh"


@router.post("/time-cost", response_model=TimeCostResponse)
def post_time_cost(
    amount: Decimal | None = Query(None, gt=0),
    hourly_income: Decimal | None = Query(None, ge=0),
    body: TimeCostRequest | None = Body(None),
):
    resolved_amount = amount if amount is not None else (body.amount if body else None)
    resolved_income = (
        hourly_income
        if hourly_income is not None
        else (body.hourly_income if body else Decimal("0"))
    )

    if resolved_amount is None or resolved_amount <= Decimal("0"):
        raise HTTPException(status_code=422, detail="amount must be greater than 0")

    result = calculate_time_cost(resolved_amount, resolved_income)
    if result is None:
        return TimeCostResponse(
            hours=None,
            label=None,
            message="Hourly income must be greater than 0 to calculate work-hour cost.",
            time_cost=None,
            value=None,
            unit="hours",
            source="user-input",
            source_url="",
            fetched_at=None,
            cache_state="unavailable",
        )

    return TimeCostResponse(
        hours=result["hours"],
        label=result["label"],
        message=None,
        time_cost=TimeCostDetail(hours=result["hours"], label=result["label"]),
        value=result["value"],
        unit=result["unit"],
        source=result["source"],
        source_url=result["source_url"],
        fetched_at=result["fetched_at"],
        cache_state=result["cache_state"],
    )


@router.get("")
def get_benchmarks(
    amount: Decimal = Query(..., gt=0),
    income: Decimal | None = Query(None, ge=0),
):
    benchmarks: dict[str, str] = {}

    fd_res = fd_benchmark(amount)
    if fd_res.get("value") is not None:
        benchmarks["fd"] = (
            f"₹{amount} -> ₹{fd_res['value']} in {fd_res['years']}y FD "
            f"(illustration at {fd_res['annual_rate_percent']}% p.a., quarterly compounding)"
        )
    else:
        benchmarks["fd"] = f"FD benchmark: {fd_res.get('note', 'reference rate not verified')}"

    gold_res = gold_benchmark(amount)
    if gold_res.get("grams") is not None:
        benchmarks["gold"] = (
            f"₹{amount} ≈ {gold_res['grams']} g gold "
            f"(spot ₹{gold_res['price_per_gram_inr']}/g; {gold_res['attribution']})"
        )
    else:
        benchmarks["gold"] = "Gold benchmark unavailable right now"

    fest_res = festival_context()
    if fest_res.get("festival"):
        benchmarks["festival"] = f"Festival context: {fest_res['festival']}"
    else:
        benchmarks["festival"] = str(fest_res.get("note") or "Holiday data unavailable")

    if income is not None and income > Decimal("0"):
        time_res = calculate_time_cost(amount, income)
        if time_res is not None:
            benchmarks["time"] = time_res["label"]

    return {
        "benchmarks": benchmarks,
        "details": {
            "fd": fd_res,
            "gold": gold_res,
            "festivals": fest_res,
        },
    }


@router.get("/gold")
def get_gold_endpoint(amount: Decimal | None = Query(None, gt=0)):
    return gold_benchmark(amount)


@router.get("/fd")
def get_fd_endpoint(
    amount: Decimal | None = Query(None, gt=0),
    years: int = Query(1, ge=1, le=30),
):
    return fd_benchmark(amount, years=years)


@router.get("/festivals")
def get_festivals_endpoint(
    year: int | None = Query(None, ge=2000, le=2100),
    month: int | None = Query(None, ge=1, le=12),
):
    return get_festivals_benchmark(year=year, month=month)


@router.get("/alternatives")
def get_alternatives_endpoint(
    amount: Decimal = Query(..., gt=0),
    years: int = Query(1, ge=1, le=30),
    scheme_code: str = Query("119551"),
):
    return alternatives(amount, years=years, scheme_code=scheme_code)


@router.get("/status")
def get_benchmarks_status():
    now = datetime.now(timezone.utc)
    cal_key = f"calendarific:IN:{now.year}-{now.year + 1}"
    cache_status = get_cache_status(["gold:xau_inr_gram", cal_key])
    entries = cache_status.get("entries", {})

    gold_entry = entries.get("gold:xau_inr_gram") or {}
    cal_entry = entries.get(cal_key) or {}
    fd_res = fd_benchmark()

    sources: dict[str, Any] = {
        "gold": {
            "source": "gold-api.com",
            "source_url": "https://api.gold-api.com/price/XAU/INR",
            "fetched_at": gold_entry.get("fetched_at"),
            "expires_at": gold_entry.get("expires_at"),
            "ttl_remaining_seconds": gold_entry.get("ttl_remaining_seconds"),
            "cache_state": gold_entry.get("cache_state") or "unavailable",
        },
        "fd": {
            "source": fd_res.get("source"),
            "source_url": fd_res.get("source_url"),
            "fetched_at": fd_res.get("fetched_at"),
            "cache_state": fd_res.get("cache_state"),
            "note": fd_res.get("note"),
        },
        "festivals": {
            "source": "calendarific.com",
            "source_url": "https://calendarific.com/api/v2/holidays",
            "fetched_at": cal_entry.get("fetched_at"),
            "expires_at": cal_entry.get("expires_at"),
            "ttl_remaining_seconds": cal_entry.get("ttl_remaining_seconds"),
            "cache_state": cal_entry.get("cache_state") or "unavailable",
        },
        "mfapi": {
            "enabled": is_mfapi_enabled(),
            "source": "mfapi.in",
            "source_url": "https://api.mfapi.in/mf",
            "fetched_at": None,
            "cache_state": "unavailable" if not is_mfapi_enabled() else "ready",
        },
        "frankfurter": {
            "enabled": is_frankfurter_enabled(),
            "source": "frankfurter.app",
            "source_url": "https://api.frankfurter.app/latest?from=USD&to=INR",
            "fetched_at": None,
            "cache_state": "unavailable" if not is_frankfurter_enabled() else "ready",
        },
    }

    return {
        "cache_backend": cache_status.get("backend", "memory_fallback"),
        "checked_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": sources,
    }
