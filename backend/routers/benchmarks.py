from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Query

router = APIRouter(prefix="/benchmarks", tags=["Benchmarks"])

_GOLD_INR_PER_GRAM = 10000.0
_FD_RATE = 0.065


def _fd_maturity(amount: float, years: int) -> float:
    return round(amount * ((1.0 + _FD_RATE / 4.0) ** (4 * years)), 2)


@router.get("/gold")
def benchmark_gold(amount: float = Query(default=10000.0, gt=0)):
    return {
        "amount": round(amount, 2),
        "grams": round(amount / _GOLD_INR_PER_GRAM, 3),
        "inr_per_gram": _GOLD_INR_PER_GRAM,
        "source": "illustrative (default ₹10,000/g)",
        "freshness": "illustrative",
    }


@router.get("/fd")
def benchmark_fd(
    amount: float = Query(default=10000.0, gt=0),
    years: int = Query(default=1, ge=1, le=20),
):
    return {
        "amount": round(amount, 2),
        "years": years,
        "rate": _FD_RATE,
        "maturity": _fd_maturity(amount, years),
        "source": "illustrative (6.5% p.a. quarterly compounding)",
        "freshness": "illustrative",
    }


@router.get("/time-cost")
def benchmark_time_cost(
    amount: float = Query(..., gt=0),
    hourly: Optional[float] = Query(default=None, gt=0),
    hourly_income: Optional[float] = Query(default=None, gt=0),
    monthly_income: Optional[float] = Query(default=None, gt=0),
):
    rate = hourly or hourly_income or 200.0
    hours = round(amount / rate, 1)
    days_of_work = round(hours / 8.0, 1)
    income_share = round(amount / monthly_income, 2) if monthly_income else None
    return {
        "amount": round(amount, 2),
        "hourly": rate,
        "hours": hours,
        "days_of_work": days_of_work,
        "income_share": income_share,
        "source": "deterministic time-cost calculation",
        "freshness": "live",
    }


@router.get("/alternatives")
def benchmark_alternatives(amount: float = Query(..., gt=0)):
    return {
        "amount": round(amount, 2),
        "gold": {
            "grams": round(amount / _GOLD_INR_PER_GRAM, 3),
            "inr_per_gram": _GOLD_INR_PER_GRAM,
            "source": "illustrative (default ₹10,000/g)",
            "freshness": "illustrative",
        },
        "fd": {
            "1y": {"rate": _FD_RATE, "maturity": _fd_maturity(amount, 1)},
            "3y": {"rate": _FD_RATE, "maturity": _fd_maturity(amount, 3)},
            "5y": {"rate": _FD_RATE, "maturity": _fd_maturity(amount, 5)},
            "source": "illustrative (6.5% p.a. quarterly compounding)",
            "freshness": "illustrative",
        },
        "source": "illustrative allocation alternatives",
        "freshness": "illustrative",
    }


@router.get("/festivals")
def benchmark_festivals():
    return {
        "country": "IN",
        "festivals": [
            {"name": "Diwali", "month": "Oct/Nov", "note": "Peak discretionary & gold gifting period"},
            {"name": "Akshaya Tritiya", "month": "Apr/May", "note": "Traditional gold purchase occasion"},
            {"name": "Navratri / Dussehra", "month": "Oct", "note": "High retail promotion season"},
        ],
        "source": "illustrative India seasonal calendar",
        "freshness": "illustrative",
    }


@router.get("/currency")
def benchmark_currency(amount: float = Query(default=1000.0, gt=0)):
    usd_inr = 84.0
    return {
        "base": "INR",
        "target": "USD",
        "rate": usd_inr,
        "amount_inr": round(amount, 2),
        "amount_usd": round(amount / usd_inr, 2),
        "source": "illustrative FX reference (₹84/USD)",
        "freshness": "illustrative",
    }


@router.get("/sources")
def benchmark_sources():
    return {
        "sources": [
            {
                "benchmark": "Gold (INR/gram)",
                "value": "₹10,000/g",
                "source": "illustrative",
                "freshness": "illustrative",
            },
            {
                "benchmark": "Fixed Deposit (p.a.)",
                "value": "6.5% quarterly",
                "source": "illustrative",
                "freshness": "illustrative",
            },
            {
                "benchmark": "Work-Hours Cost",
                "value": "amount / hourly_earnings",
                "source": "deterministic user profile",
                "freshness": "live",
            },
            {
                "benchmark": "Seasonal Festivals",
                "value": "India retail calendar",
                "source": "illustrative",
                "freshness": "illustrative",
            },
            {
                "benchmark": "USD/INR Reference",
                "value": "₹84.00/USD",
                "source": "illustrative",
                "freshness": "illustrative",
            },
        ],
        "source": "CLAR benchmark transparency table",
        "freshness": "illustrative",
    }
