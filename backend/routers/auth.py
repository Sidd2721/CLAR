from uuid import UUID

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

    # In non-production, allow pasting/issuing a valid CLAR dev JWT and ensure the user exists
    if settings.APP_ENV.lower() != "production":
        try:
            claims = decode_jwt(token)
            sub = str(claims.get("sub") or "").strip()
            raw_email = claims.get("email")
            resolved_email = (
                str(raw_email).strip()
                if raw_email
                else f"{sub or 'dev'}@clar.local"
            )

            parsed_uuid: UUID | None = None
            try:
                parsed_uuid = UUID(sub)
            except Exception:
                parsed_uuid = None

            if parsed_uuid is not None:
                existing = db.query(User).filter(User.id == parsed_uuid).first()
                if existing is not None:
                    return LoginResponse(access_token=token)
                by_email = db.query(User).filter(User.email == resolved_email).first()
                if by_email is not None:
                    reissued = create_jwt({"sub": str(by_email.id), "email": by_email.email})
                    return LoginResponse(access_token=reissued)
                user = User(id=parsed_uuid, email=resolved_email)
                db.add(user)
                db.commit()
                return LoginResponse(access_token=token)

            by_email = db.query(User).filter(User.email == resolved_email).first()
            if by_email is None:
                by_email = User(email=resolved_email)
                db.add(by_email)
                db.commit()
                db.refresh(by_email)
            reissued = create_jwt({"sub": str(by_email.id), "email": by_email.email})
            return LoginResponse(access_token=reissued)
        except Exception:
            pass

    return _issue_app_jwt_from_google(token, db)


@router.get("/me", response_model=UserResponse)
def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        user_id=user["user_id"],
        email=user.get("email"),
    )
