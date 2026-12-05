from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from google.oauth2 import id_token
from google.auth.transport import requests

from backend.core.config import settings


JWT_ISSUER = "clar"
JWT_AUDIENCE = "clar-api"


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
            "sub": idinfo["sub"],
            "user_id": idinfo["sub"],
            "email": idinfo.get("email"),
            "name": idinfo.get("name"),
        }
    except Exception:
        raise ValueError("Invalid Google token")


# =========================
# JWT CREATION
# =========================
def create_jwt(payload: dict) -> str:
    now = datetime.now(tz=timezone.utc)
    expire = now + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)

    token_payload = payload.copy()
    token_payload.setdefault("iss", JWT_ISSUER)
    token_payload.setdefault("aud", JWT_AUDIENCE)
    token_payload["iat"] = int(now.timestamp())
    token_payload["exp"] = int(expire.timestamp())

    return jwt.encode(
        token_payload,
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
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
        )
    except JWTError:
        raise ValueError("Invalid or expired JWT")
