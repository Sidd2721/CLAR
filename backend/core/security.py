from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from google.oauth2 import id_token
from google.auth.transport import requests

from backend.core.config import settings


# =========================
# GOOGLE OAUTH VERIFICATION
# =========================
def verify_google_token(token: str) -> dict:
    """
    Verify Google ID token and extract user identity.
    """
    try:
        idinfo = id_token.verify_oauth2_token(
            token,
            requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )

        return {
            "user_id": idinfo["sub"],
            "email": idinfo["email"],
        }
    except Exception:
        raise ValueError("Invalid Google token")


# =========================
# JWT CREATION (FIXED)
# =========================
def create_jwt(payload: dict) -> str:
    expire = datetime.now(tz=timezone.utc) + timedelta(
        minutes=settings.JWT_EXPIRE_MINUTES
    )

    payload = payload.copy()
    payload["exp"] = int(expire.timestamp())  # ✅ CORRECT

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


# =========================
# JWT DECODING
# =========================
def decode_jwt(token: str) -> dict:
    try:
        return jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
            options={"verify_aud": False},
        )
    except JWTError:
        raise ValueError("Invalid or expired JWT")
