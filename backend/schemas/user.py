from pydantic import BaseModel, Field


class UserSession(BaseModel):
    user_id: str = Field(
        ...,
        description="Google account subject ID",
        example="109876543210",
    )

    email: str = Field(
        ...,
        description="User email (read-only)",
        example="user@gmail.com",
    )

    class Config:
        extra = "forbid"
