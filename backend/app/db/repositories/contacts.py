"""Contact repository — all operations strictly scoped by user_id."""

import uuid
from datetime import datetime, timezone
from typing import Any

from app.db.mongo import get_database


async def create_contact(
    user_id: str,
    display_name: str,
    relationship: str,
    verified_numbers: list[str],
    preferred_channels: list[str],
    notes: str | None = None,
) -> dict[str, Any]:
    """Insert a new trusted contact document scoped to user_id."""
    db = get_database()
    contact_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    doc = {
        "contact_id": contact_id,
        "user_id": user_id,
        "display_name": display_name,
        "relationship": relationship,
        "verified_numbers": verified_numbers,
        "preferred_channels": preferred_channels,
        "last_verified_at": None,
        "verification_method": None,
        "notes": notes,
        "created_at": now,
        "updated_at": now,
    }
    await db.contacts.insert_one(doc)
    return doc


async def get_contact_by_id(user_id: str, contact_id: str) -> dict[str, Any] | None:
    """Find a contact by user_id and contact_id."""
    db = get_database()
    return await db.contacts.find_one({"user_id": user_id, "contact_id": contact_id})


async def list_contacts(user_id: str) -> list[dict[str, Any]]:
    """List all trusted contacts belonging to the user."""
    db = get_database()
    cursor = db.contacts.find({"user_id": user_id}).sort("display_name", 1)
    return await cursor.to_list(length=1000)


async def update_contact(
    user_id: str,
    contact_id: str,
    updates: dict[str, Any],
) -> dict[str, Any] | None:
    """Apply partial updates to a contact scoped by user_id."""
    db = get_database()
    updates["updated_at"] = datetime.now(timezone.utc)

    result = await db.contacts.find_one_and_update(
        {"user_id": user_id, "contact_id": contact_id},
        {"$set": updates},
        return_document=True,
    )
    return result


async def delete_contact(user_id: str, contact_id: str) -> bool:
    """Delete a contact scoped by user_id. Returns True if deleted."""
    db = get_database()
    res = await db.contacts.delete_one({"user_id": user_id, "contact_id": contact_id})
    return res.deleted_count > 0


async def ensure_indexes() -> None:
    """Create indexes for fast contact lookups scoped by user."""
    db = get_database()
    await db.contacts.create_index([("user_id", 1), ("contact_id", 1)], unique=True)
    await db.contacts.create_index([("user_id", 1), ("verified_numbers", 1)])
