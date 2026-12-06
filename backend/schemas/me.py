from typing import Any, Optional
from pydantic import BaseModel


class MeExportResponse(BaseModel):
    user: dict[str, Any]
    profile: Optional[dict[str, Any]] = None
    goals: list[dict[str, Any]]
    decisions: list[dict[str, Any]]
    feedback: list[dict[str, Any]]
    sandbox: dict[str, Any]


class MeDeleteResponse(BaseModel):
    deleted: bool
    user_id: str
