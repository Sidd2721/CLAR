from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.core.config import settings
from backend.core.dependencies import get_current_user
from backend.core.security import (
    create_jwt,
    decode_jwt,
    verify_google_token,
)
from backend.db.models import User
from backend.db.session import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    token: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    user_id: str
    email: str | None = None


def _find_or_create_user(db: Session, *, google_sub: str, email: str | None) -> User:
    user = db.query(User).filter(User.google_sub == google_sub).first()
    if user is not None:
        return user

    resolved_email = email or f"{google_sub}@google.local"
    user = db.query(User).filter(User.email == resolved_email).first()
    if user is not None:
        user.google_sub = google_sub
        db.commit()
        db.refresh(user)
        return user

    user = User(email=resolved_email, google_sub=google_sub)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _issue_app_jwt_from_google(google_token: str, db: Session) -> LoginResponse:
    try:
        user_info = verify_google_token(google_token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    user = _find_or_create_user(
        db,
        google_sub=user_info["sub"],
        email=user_info.get("email"),
    )

    access_token = create_jwt(
        {
            "sub": str(user.id),
            "email": user.email,
        }
    )
    return LoginResponse(access_token=access_token)


@router.post("/google", response_model=LoginResponse)
def google_login(payload: LoginRequest, db: Session = Depends(get_db)):
    return _issue_app_jwt_from_google(payload.token, db)


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    token = payload.token

    # In non-production, allow pasting a valid CLAR dev JWT
    if settings.APP_ENV.lower() != "production":
        try:
            decode_jwt(token)
            return LoginResponse(access_token=token)
        except Exception:
            pass

    return _issue_app_jwt_from_google(token, db)


@router.get("/me", response_model=UserResponse)
def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        user_id=user["user_id"],
        email=user.get("email"),
    )
