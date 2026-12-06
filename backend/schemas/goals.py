from datetime import date
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class GoalCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(..., min_length=1, max_length=200)
    target_amount_paise: int = Field(..., ge=0)
    saved_amount_paise: int = Field(default=0, ge=0)
    target_date: Optional[date] = None
    monthly_amount_paise: int = Field(default=0, ge=0)
    is_active: bool = True


class GoalUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    target_amount_paise: Optional[int] = Field(default=None, ge=0)
    saved_amount_paise: Optional[int] = Field(default=None, ge=0)
    target_date: Optional[date] = None
    monthly_amount_paise: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class GoalResponse(BaseModel):
    id: str
    title: str
    target_amount_paise: int
    saved_amount_paise: int
    target_date: Optional[date] = None
    monthly_amount_paise: int
    is_active: bool
    created_at: str
    updated_at: str
