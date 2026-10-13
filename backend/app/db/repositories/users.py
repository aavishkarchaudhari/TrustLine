"""User repository — all queries scoped to the users collection."""

import uuid
from datetime import datetime, timezone
from typing import Any

from app.db.mongo import get_database


async def create_user(
    email: str,
    password_hash: str,
    display_name: str,
) -> dict[str, Any]:
    """Insert a new user document and return it."""
    db = get_database()
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    doc = {
        "user_id": user_id,
        "email": email,
        "password_hash": password_hash,
        "display_name": display_name,
        "settings": {
            "retain_audio": False,
            "retain_transcript": False,
            "store_history": True,
        },
        "created_at": now,
    }
    await db.users.insert_one(doc)
    return doc


async def get_user_by_email(email: str) -> dict[str, Any] | None:
    """Find a user by their email address."""
    db = get_database()
    return await db.users.find_one({"email": email})


async def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    """Find a user by their UUID."""
    db = get_database()
    return await db.users.find_one({"user_id": user_id})


async def ensure_indexes() -> None:
    """Create unique indexes for user lookups."""
    db = get_database()
    await db.users.create_index("user_id", unique=True)
    await db.users.create_index("email", unique=True)
