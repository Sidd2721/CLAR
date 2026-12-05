from pydantic import BaseModel, Field
from backend.schemas.common import Persona, Category


class IntentSchema(BaseModel):
    amount: float = Field(
        ...,
        gt=0,
        le=1_000_000,
        description="Amount user intends to spend",
        example=2500,
    )

    category: Category = Field(
        ...,
        description="Spending category",
        example="food",
    )

    persona: Persona = Field(
        ...,
        description="UI persona (presentation only)",
        example="aspirant",
    )

    daily_spend_count: int = Field(
        ...,
        ge=0,
        le=50,
        description="Number of spends today",
        example=5,
    )

    monthly_micro_spend_total: float = Field(
        ...,
        ge=0,
        le=100_000,
        description="Total of small frequent spends this month",
        example=4200,
    )

    monthly_income: float = Field(
        ...,
        gt=0,
        le=10_000_000,
        description="Declared monthly income",
        example=30000,
    )

    hourly_income: float = Field(
        ...,
        gt=0,
        le=100_000,
        description="Approximate hourly income",
        example=200,
    )

    goal_active: bool = Field(
        ...,
        description="Whether user has an active financial goal",
        example=True,
    )

    class Config:
        extra = "forbid"  # 🚨 No surprise fields allowed
