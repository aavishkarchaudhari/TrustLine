"""FastAPI dependencies shared across routers."""

from typing import Any

import jwt as pyjwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings
from app.db.repositories import users as user_repo
from app.utils.security import decode_access_token

_bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict[str, Any]:
    """Extract and validate the JWT, then load the user from the database.

    Returns the full user document.
    Raises 401 on missing, expired, or invalid tokens and unknown users.
    """
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required.")

    settings = get_settings()
    token = credentials.credentials

    try:
        payload = decode_access_token(
            token, settings.secret_key, settings.jwt_algorithm
        )
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired.")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")

    user_id: str | None = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload.")

    user = await user_repo.get_user_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="User not found.")

    return user
