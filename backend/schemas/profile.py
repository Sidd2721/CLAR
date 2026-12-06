from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.common import Persona


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    monthly_income_paise: Optional[int] = Field(default=None, ge=0, le=1_000_000_000)
    hourly_income_paise: Optional[int] = Field(default=None, ge=0, le=10_000_000)
    persona: Optional[Persona] = None
    goal_active: Optional[bool] = None
    daily_spend_count: Optional[int] = Field(default=None, ge=0, le=50)
    monthly_micro_spend_total_paise: Optional[int] = Field(
        default=None, ge=0, le=10_000_000
    )


class ProfileResponse(BaseModel):
    monthly_income_paise: int
    hourly_income_paise: int
    persona: Persona
    active_goal_id: Optional[str] = None
    goal_active: bool
    daily_spend_count: int
    monthly_micro_spend_total_paise: int
