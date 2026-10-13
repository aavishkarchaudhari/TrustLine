"""Authentication service — registration and login orchestration."""

from typing import Any

from app.config import get_settings
from app.db.repositories import users as user_repo
from app.utils.security import create_access_token, hash_password, verify_password


class AuthError(Exception):
    """Raised when authentication or registration fails."""

    def __init__(self, detail: str, status_code: int = 400) -> None:
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


async def register_user(
    email: str,
    password: str,
    display_name: str,
) -> dict[str, Any]:
    """Create a new user account.

    Raises ``AuthError`` if the email is already taken.
    """
    normalized_email = email.lower().strip()
    existing = await user_repo.get_user_by_email(normalized_email)
    if existing is not None:
        raise AuthError(
            "An account with this email already exists.", status_code=409
        )

    password_hash = hash_password(password)
    user = await user_repo.create_user(
        email=normalized_email,
        password_hash=password_hash,
        display_name=display_name.strip(),
    )
    return user


async def authenticate_user(email: str, password: str) -> str:
    """Validate credentials and return a signed JWT.

    Raises ``AuthError`` on invalid email or password.
    """
    normalized_email = email.lower().strip()
    user = await user_repo.get_user_by_email(normalized_email)

    if user is None or not verify_password(password, user["password_hash"]):
        raise AuthError("Invalid email or password.", status_code=401)

    settings = get_settings()
    token = create_access_token(
        data={"sub": user["user_id"]},
        secret=settings.secret_key,
        algorithm=settings.jwt_algorithm,
        expires_minutes=settings.jwt_access_token_expire_minutes,
    )
    return token
