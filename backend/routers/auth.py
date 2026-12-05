from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.core.security import (
    create_jwt,
    verify_google_token,
    decode_jwt,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    token: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    token = payload.token

    # -------------------------------------------------
    # ✅ DEV MODE: If token is already a valid CLAR JWT
    # -------------------------------------------------
    try:
        decoded = decode_jwt(token)
        return LoginResponse(access_token=token)
    except Exception:
        pass  # Not a CLAR JWT, continue

    # -------------------------------------------------
    # ✅ PROD MODE: Verify Google ID token
    # -------------------------------------------------
    try:
        user_info = verify_google_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    # Create CLAR JWT from Google identity
    access_token = create_jwt(
        user_id=user_info["sub"],
        email=user_info.get("email"),
    )

    return LoginResponse(access_token=access_token)
