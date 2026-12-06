from datetime import datetime, timedelta, timezone
import pytest
from jose import jwt

from backend.core.config import settings
from backend.core.security import (
    JWT_AUDIENCE,
    JWT_ISSUER,
    create_jwt,
    decode_jwt,
)


def test_jwt_round_trip_and_claims():
    token = create_jwt({"sub": "user-123", "email": "alice@example.com"})
    decoded = decode_jwt(token)

    assert decoded["sub"] == "user-123"
    assert decoded["email"] == "alice@example.com"
    assert decoded["iss"] == JWT_ISSUER
    assert decoded["aud"] == JWT_AUDIENCE
    assert "iat" in decoded
    assert "exp" in decoded
    assert decoded["exp"] - decoded["iat"] == settings.JWT_EXPIRE_MINUTES * 60


def test_jwt_rejects_expired_token():
    now = datetime.now(tz=timezone.utc)
    expired_payload = {
        "sub": "user-123",
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": int((now - timedelta(minutes=60)).timestamp()),
        "exp": int((now - timedelta(minutes=5)).timestamp()),
    }
    token = jwt.encode(
        expired_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    with pytest.raises(ValueError, match="Invalid or expired JWT"):
        decode_jwt(token)


def test_jwt_rejects_wrong_audience_or_issuer():
    now = datetime.now(tz=timezone.utc)
    bad_aud_payload = {
        "sub": "user-123",
        "iss": JWT_ISSUER,
        "aud": "wrong-audience",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=30)).timestamp()),
    }
    token = jwt.encode(
        bad_aud_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    with pytest.raises(ValueError, match="Invalid or expired JWT"):
        decode_jwt(token)


def test_jwt_rejects_tampered_token():
    token = create_jwt({"sub": "user-123"})
    tampered = token[:-4] + "xxxx"
    with pytest.raises(ValueError, match="Invalid or expired JWT"):
        decode_jwt(tampered)
