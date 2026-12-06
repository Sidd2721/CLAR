from enum import Enum
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class OutcomeType(str, Enum):
    PURCHASED = "purchased"
    DELAYED = "delayed"
    SKIPPED = "skipped"
    UNDECIDED = "undecided"


class FeedbackRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    outcome: OutcomeType
    notes: Optional[str] = Field(default=None, max_length=1000)


class FeedbackResponse(BaseModel):
    id: str
    decision_id: str
    outcome: OutcomeType
    notes: Optional[str] = None
    updated_at: str
