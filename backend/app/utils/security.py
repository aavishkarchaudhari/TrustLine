"""Password hashing and JWT token utilities.

Uses bcrypt for password hashing and PyJWT for token operations.
Secrets are never hard-coded — they are passed in from config.
"""

from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Return a bcrypt hash of the given plaintext password."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(
    data: dict[str, Any],
    secret: str,
    algorithm: str,
    expires_minutes: int,
) -> str:
    """Create a signed JWT with an expiry claim."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=expires_minutes)
    to_encode["exp"] = expire
    return jwt.encode(to_encode, secret, algorithm=algorithm)


def decode_access_token(
    token: str,
    secret: str,
    algorithm: str,
) -> dict[str, Any]:
    """Decode and verify a JWT.

    Raises ``jwt.ExpiredSignatureError`` or ``jwt.InvalidTokenError``
    on failure.
    """
    return jwt.decode(token, secret, algorithms=[algorithm])
