"""External benchmark data providers."""

from backend.benchmarks.providers.calendarific import (
    CALENDARIFIC_TTL_SECONDS,
    fetch_india_holidays,
)
from backend.benchmarks.providers.frankfurter import (
    FRANKFURTER_CACHE_KEY,
    FRANKFURTER_TTL_SECONDS,
    fetch_usd_inr_rate,
    is_frankfurter_enabled,
)
from backend.benchmarks.providers.gold_api import (
    GOLD_ATTRIBUTION,
    GOLD_CACHE_KEY,
    GOLD_TTL_SECONDS,
    TROY_OUNCE_TO_GRAMS,
    fetch_gold_price_inr_per_gram,
)
from backend.benchmarks.providers.mfapi import (
    MFAPI_TTL_SECONDS,
    fetch_mf_nav,
    is_mfapi_enabled,
)

__all__ = [
    "CALENDARIFIC_TTL_SECONDS",
    "FRANKFURTER_CACHE_KEY",
    "FRANKFURTER_TTL_SECONDS",
    "GOLD_ATTRIBUTION",
    "GOLD_CACHE_KEY",
    "GOLD_TTL_SECONDS",
    "MFAPI_TTL_SECONDS",
    "TROY_OUNCE_TO_GRAMS",
    "fetch_gold_price_inr_per_gram",
    "fetch_india_holidays",
    "fetch_mf_nav",
    "fetch_usd_inr_rate",
    "is_frankfurter_enabled",
    "is_mfapi_enabled",
]
