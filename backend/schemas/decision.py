from typing import List
from pydantic import BaseModel, Field
from backend.schemas.common import DecisionType


class DecisionResponse(BaseModel):
    decision: DecisionType = Field(
        ...,
        description="System decision",
        example="REFLECT",
    )

    reasons: List[str] = Field(
        ...,
        description="Human-readable explanations",
        example=[
            "High frequency spending detected in a short time window.",
            "Small frequent expenses are adding up significantly.",
        ],
    )

    class Config:
        extra = "forbid"
