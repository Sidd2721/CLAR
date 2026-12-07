from __future__ import annotations

from datetime import date
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.reasoning.engine import ALL_CATEGORIES


# ==============================================================================
# AUTH SCHEMAS
# ==============================================================================
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=320)
    password: str = Field(..., min_length=6, max_length=256)
    name: Optional[str] = Field(default=None, max_length=200)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=320)
    password: str = Field(..., min_length=1, max_length=256)


class GoogleLoginRequest(BaseModel):
    id_token: Optional[str] = None
    token: Optional[str] = None


class AuthResponse(BaseModel):
    token: str
    user_id: str
    email: Optional[str] = None
    name: Optional[str] = None


class MeResponse(BaseModel):
    user_id: str
    email: Optional[str] = None
    name: Optional[str] = None
    is_guest: bool = False


class LogoutResponse(BaseModel):
    ok: bool = True
    note: str = "stateless — delete the client token"


# ==============================================================================
# SIMULATION SCHEMAS
# ==============================================================================
class SimulateRequest(BaseModel):
    amount: float = Field(..., gt=0)
    category: str
    is_essential: bool = False
    planned_date: Optional[date] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        norm = v.strip().lower()
        if norm not in ALL_CATEGORIES:
            raise ValueError(f"Unsupported category: {v!r}")
        return norm


class GuestSimulateRequest(SimulateRequest):
    monthly_income: Optional[float] = Field(default=None, gt=0)
    hourly_earnings: Optional[float] = Field(default=None, gt=0)
    monthly_hours: float = Field(default=160.0, gt=0)
    discretionary_budget: Optional[float] = Field(default=None, ge=0)
    essential_expenses: Optional[float] = Field(default=None, ge=0)
    spends_per_day: Optional[float] = Field(default=None, ge=0)
    small_spend_total: Optional[float] = Field(default=None, ge=0)
    goal_title: Optional[str] = None
    goal_target: Optional[float] = Field(default=None, gt=0)
    goal_saved: Optional[float] = Field(default=None, ge=0)
    goal_monthly: Optional[float] = Field(default=None, gt=0)
    similar_last_30d: float = Field(default=0.0, ge=0)
    similar_count_30d: int = Field(default=0, ge=0)


class SimulateResponse(BaseModel):
    decision_id: Optional[str] = None
    verdict: str
    score: float
    sentence: str
    reasons: List[str]
    awareness: Dict[str, Any]
    alignment: Dict[str, Any]
    alternatives: Dict[str, Any]


# ==============================================================================
# DECISIONS SCHEMAS
# ==============================================================================
class OutcomeRequest(BaseModel):
    outcome: Literal["purchased", "delayed", "skipped", "undecided"]


class OutcomeResponse(BaseModel):
    decision_id: str
    outcome: str


class DecisionItemResponse(BaseModel):
    id: str
    amount: float
    category: str
    verdict: str
    reasons: List[str]
    created_at: str
    outcome: Optional[str] = None
    planned_date: Optional[date] = None


class DecisionsListResponse(BaseModel):
    total: int
    items: List[DecisionItemResponse]
    outcome_map: Dict[str, str]


# ==============================================================================
# DASHBOARD & INSIGHTS SCHEMAS
# ==============================================================================
class DashboardSummaryResponse(BaseModel):
    total: int
    total_decisions: int
    evaluated_amount: float
    skipped: int
    delayed: int
    pause_count: int
    pause_rate: float
    active_goals: int
    ALLOW: int = 0
    WARN: int = 0
    REFLECT: int = 0


class MonthlyInsightsResponse(BaseModel):
    month: str
    total: int
    verdict_counts: Dict[str, int]
    pause_rate: float
    by_category: Dict[str, Dict[str, Any]]
    amount_total: float
    date_from: Optional[str] = None
    date_to: Optional[str] = None


# ==============================================================================
# GOALS SCHEMAS
# ==============================================================================
class GoalCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    target_amount: float = Field(..., gt=0)
    saved_amount: float = Field(default=0.0, ge=0)
    monthly_contribution: float = Field(default=0.0, ge=0)
    is_active: bool = True
    target_date: Optional[date] = None


class GoalUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    target_amount: Optional[float] = Field(default=None, gt=0)
    saved_amount: Optional[float] = Field(default=None, ge=0)
    monthly_contribution: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None
    target_date: Optional[date] = None


class GoalResponse(BaseModel):
    id: str
    title: str
    target_amount: float
    saved_amount: float
    monthly_contribution: float
    is_active: bool
    created_at: str
    target_date: Optional[date] = None


class GoalImpactResponse(BaseModel):
    goal_id: str
    goal_title: str
    months_now: Optional[float] = None
    months_if_all_funded_from_goal: Optional[float] = None
    decisions_considered: int


# ==============================================================================
# PROFILE SCHEMAS
# ==============================================================================
class ProfileUpdateRequest(BaseModel):
    monthly_income: Optional[float] = Field(default=None, ge=0)
    hourly_earnings: Optional[float] = Field(default=None, ge=0)
    monthly_hours: Optional[float] = Field(default=None, gt=0)
    discretionary_budget: Optional[float] = Field(default=None, ge=0)
    essential_expenses: Optional[float] = Field(default=None, ge=0)
    spends_per_day: Optional[int] = Field(default=None, ge=0)
    small_spend_total: Optional[float] = Field(default=None, ge=0)
    persona: Optional[Literal["aspirant", "family", "senior"]] = None


class ProfileResponse(BaseModel):
    monthly_income: float
    hourly_earnings: float
    monthly_hours: float
    discretionary_budget: float
    essential_expenses: float
    spends_per_day: int
    small_spend_total: float
    persona: str


# ==============================================================================
# SANDBOX SCHEMAS
# ==============================================================================
class SandboxComputeRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    kind: Literal["reduce_spends", "cancel_subscription", "delay_purchase", "save_more"] = "delay_purchase"
    amount: float = Field(default=0.0, ge=0)
    category: str = "other"
    monthly_income: float = Field(default=0.0, ge=0)
    monthly_saving: float = Field(default=0.0, ge=0)


class SandboxComputeResponse(BaseModel):
    kind: str
    inputs: Dict[str, Any]
    projections: Dict[str, Any]


class SandboxSaveRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    name: str = Field(default="Sandbox Scenario", min_length=1, max_length=128)
    kind: str = "delay_purchase"
    amount: float = Field(default=0.0, ge=0)
    category: str = "other"
    inputs: Optional[Dict[str, Any]] = None
    projections: Optional[Dict[str, Any]] = None


class SandboxItemResponse(BaseModel):
    id: str
    name: str
    kind: str
    amount: float
    category: str
    inputs: Dict[str, Any]
    projections: Dict[str, Any]
    created_at: str


# ==============================================================================
# HEALTH SCHEMA
# ==============================================================================
class HealthResponse(BaseModel):
    status: str = "ok"
    engine_version: str = "1.0.0"
