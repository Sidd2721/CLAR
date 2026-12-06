from __future__ import annotations

import logging
import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, status

logger = logging.getLogger("uvicorn.error")
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

_google_request = google_requests.Request()
from sqlalchemy.orm import Session

from backend.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from backend.db.models import User
from backend.db.session import get_db
from backend.schemas.api import (
    AuthResponse,
    GoogleLoginRequest,
    LoginRequest,
    LogoutResponse,
    MeResponse,
    RegisterRequest,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


def _auth_response(user: User) -> AuthResponse:
    token = create_access_token(str(user.id))
    return AuthResponse(
        token=token,
        user_id=str(user.id),
        email=user.email,
        name=user.name,
    )


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        name=payload.name.strip() if payload.name else None,
        is_guest=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _auth_response(user)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return _auth_response(user)


@router.post("/guest", response_model=AuthResponse)
def guest_login(db: Session = Depends(get_db)):
    guest_id = uuid.uuid4()
    user = User(
        id=guest_id,
        email=f"guest_{guest_id.hex[:12]}@guest.clar.local",
        name="Guest",
        is_guest=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _auth_response(user)


@router.post("/google", response_model=AuthResponse)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    client_id = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
    if not client_id or client_id == "dummy":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google Sign-In is not configured on this deployment",
        )

    raw_token = payload.id_token or payload.token
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Missing id_token",
        )

    try:
        idinfo = google_id_token.verify_oauth2_token(
            raw_token,
            _google_request,
            client_id,
            clock_skew_in_seconds=300,
        )
    except Exception as exc:
        logger.warning(
            "Google ID token verification failed (%s): %s (client_id=%s..., token_len=%d)",
            type(exc).__name__,
            exc,
            client_id[:16],
            len(raw_token),
        )
        print(
            f"[CLAR AUTH] Google ID token verification failed ({type(exc).__name__}): {exc}",
            flush=True,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google ID token",
        )

    google_sub = str(idinfo["sub"])
    email = (idinfo.get("email") or f"{google_sub}@google.local").strip().lower()
    name = idinfo.get("name")

    user = db.query(User).filter(User.google_sub == google_sub).first()
    if user is None:
        user = db.query(User).filter(User.email == email).first()
        if user is not None:
            user.google_sub = google_sub
            if name and not user.name:
                user.name = name
            db.commit()
            db.refresh(user)
        else:
            user = User(
                email=email,
                name=name,
                google_sub=google_sub,
                is_guest=False,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

    return _auth_response(user)


@router.get("/me", response_model=MeResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return MeResponse(
        user_id=str(current_user.id),
        email=current_user.email,
        name=current_user.name,
        is_guest=bool(current_user.is_guest),
    )


@router.post("/logout", response_model=LogoutResponse)
def logout(current_user: User = Depends(get_current_user)):
    return LogoutResponse()
