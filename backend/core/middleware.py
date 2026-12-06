from fastapi import Depends, Header, HTTPException, status
from backend.core.security import decode_jwt


def get_current_user(
    authorization: str = Header(...),
) -> dict:
    """
    Extracts and validates JWT from Authorization header.
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header",
        )

    token = authorization.replace("Bearer ", "")

    try:
        return decode_jwt(token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
