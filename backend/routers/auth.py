from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from backend.core.config import settings
from backend.core.dependencies import get_current_user
from backend.core.security import (
    create_jwt,
    decode_jwt,
    verify_google_token,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    token: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    user_id: str
    email: str | None = None


def _issue_app_jwt_from_google(google_token: str) -> LoginResponse:
    try:
        user_info = verify_google_token(google_token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    access_token = create_jwt(
        {
            "sub": user_info["sub"],
            "email": user_info.get("email"),
        }
    )
    return LoginResponse(access_token=access_token)


@router.post("/google", response_model=LoginResponse)
def google_login(payload: LoginRequest):
    return _issue_app_jwt_from_google(payload.token)


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    token = payload.token

    # In non-production, allow pasting a valid CLAR dev JWT
    if settings.APP_ENV.lower() != "production":
        try:
            decode_jwt(token)
            return LoginResponse(access_token=token)
        except Exception:
            pass

    return _issue_app_jwt_from_google(token)


@router.get("/me", response_model=UserResponse)
def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        user_id=user["user_id"],
        email=user.get("email"),
    )
