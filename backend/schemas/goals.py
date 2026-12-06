from datetime import date
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class GoalCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(..., min_length=1, max_length=200)
    target_amount_paise: int = Field(..., ge=0)
    saved_amount_paise: int = Field(default=0, ge=0)
    target_date: Optional[date] = None
    monthly_amount_paise: int = Field(default=0, ge=0)
    is_active: bool = True

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped


class GoalUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    target_amount_paise: Optional[int] = Field(default=None, ge=0)
    saved_amount_paise: Optional[int] = Field(default=None, ge=0)
    target_date: Optional[date] = None
    monthly_amount_paise: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        stripped = v.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped

    @model_validator(mode="after")
    def reject_null_for_non_nullable_fields(self) -> "GoalUpdateRequest":
        non_nullable = {
            "title",
            "target_amount_paise",
            "saved_amount_paise",
            "monthly_amount_paise",
            "is_active",
        }
        for field in self.model_fields_set & non_nullable:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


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
