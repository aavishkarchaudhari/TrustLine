"""Contact service orchestrating validation, normalization, and persistence."""

from typing import Any

from app.core.trust_graph.identity_check import IdentitySignals, check_identity
from app.core.trust_graph.phone import InvalidPhoneNumberError, normalize_phone_number
from app.db.repositories import contacts as contacts_repo
from app.schemas.contact import ContactCreate, ContactUpdate


class ContactValidationError(ValueError):
    """Raised when contact input data fails validation."""


def _normalize_numbers(raw_numbers: list[str]) -> list[str]:
    """Normalize a list of numbers to E.164 and remove duplicates."""
    normalized: list[str] = []
    seen: set[str] = set()

    for num in raw_numbers:
        cleaned = num.strip()
        if not cleaned:
            continue
        try:
            norm = normalize_phone_number(cleaned)
        except InvalidPhoneNumberError as exc:
            raise ContactValidationError(
                f"Invalid phone number '{num}': {exc}"
            ) from exc

        if norm not in seen:
            seen.add(norm)
            normalized.append(norm)

    if not normalized:
        raise ContactValidationError("At least one valid phone number is required.")

    return normalized


async def create_contact(user_id: str, payload: ContactCreate) -> dict[str, Any]:
    """Validate numbers and persist a new trusted contact."""
    norm_numbers = _normalize_numbers(payload.verified_numbers)
    preferred_channels = [
        ch.strip().lower() for ch in payload.preferred_channels if ch.strip()
    ]
    if not preferred_channels:
        preferred_channels = ["cellular_call"]

    return await contacts_repo.create_contact(
        user_id=user_id,
        display_name=payload.display_name.strip(),
        relationship=payload.relationship.strip(),
        verified_numbers=norm_numbers,
        preferred_channels=preferred_channels,
        notes=payload.notes.strip() if payload.notes else None,
    )


async def create_contacts_batch(
    user_id: str,
    contacts: list[ContactCreate],
) -> dict[str, Any]:
    """Bulk validate and persist multiple contacts, skipping invalid or duplicate entries gracefully."""
    inserted = 0
    errors: list[str] = []

    # Pre-fetch existing contacts to avoid saving exact duplicate phone numbers
    existing = await contacts_repo.list_contacts(user_id=user_id)
    existing_numbers: set[str] = set()
    for c in existing:
        for num in c.get("verified_numbers", []):
            existing_numbers.add(num)

    for item in contacts:
        try:
            norm_numbers = _normalize_numbers(item.verified_numbers)
            # Check if all numbers already exist in user's contact list
            if all(num in existing_numbers for num in norm_numbers):
                errors.append(f"Skipped '{item.display_name}': Phone number already saved.")
                continue

            preferred_channels = [
                ch.strip().lower() for ch in item.preferred_channels if ch.strip()
            ]
            if not preferred_channels:
                preferred_channels = ["cellular_call"]

            await contacts_repo.create_contact(
                user_id=user_id,
                display_name=item.display_name.strip(),
                relationship=item.relationship.strip() if item.relationship else "Contact",
                verified_numbers=norm_numbers,
                preferred_channels=preferred_channels,
                notes=item.notes.strip() if item.notes else None,
            )
            for num in norm_numbers:
                existing_numbers.add(num)
            inserted += 1
        except Exception as exc:
            errors.append(f"Failed '{item.display_name}': {str(exc)}")

    return {
        "inserted_count": inserted,
        "skipped_count": len(contacts) - inserted,
        "errors": errors[:50],
    }


async def get_contact(user_id: str, contact_id: str) -> dict[str, Any] | None:
    """Retrieve a single contact scoped to user_id."""
    return await contacts_repo.get_contact_by_id(user_id=user_id, contact_id=contact_id)


async def list_contacts(user_id: str) -> list[dict[str, Any]]:
    """List all contacts for the specified user."""
    return await contacts_repo.list_contacts(user_id=user_id)


async def update_contact(
    user_id: str,
    contact_id: str,
    payload: ContactUpdate,
) -> dict[str, Any] | None:
    """Update contact attributes after validating numbers if present."""
    updates: dict[str, Any] = {}

    if payload.display_name is not None:
        updates["display_name"] = payload.display_name.strip()
    if payload.relationship is not None:
        updates["relationship"] = payload.relationship.strip()
    if payload.verified_numbers is not None:
        updates["verified_numbers"] = _normalize_numbers(payload.verified_numbers)
    if payload.preferred_channels is not None:
        updates["preferred_channels"] = [
            ch.strip().lower() for ch in payload.preferred_channels if ch.strip()
        ]
    if payload.notes is not None:
        updates["notes"] = payload.notes.strip() if payload.notes else None

    if not updates:
        return await get_contact(user_id=user_id, contact_id=contact_id)

    return await contacts_repo.update_contact(
        user_id=user_id,
        contact_id=contact_id,
        updates=updates,
    )


async def delete_contact(user_id: str, contact_id: str) -> bool:
    """Delete a contact scoped to user_id."""
    return await contacts_repo.delete_contact(user_id=user_id, contact_id=contact_id)


async def evaluate_identity(
    user_id: str,
    reported_number: str | None = None,
    claimed_identity: str | None = None,
    channel: str | None = None,
    metadata_source: str = "user_entered",
) -> IdentitySignals:
    """Load user contacts and produce identity consistency signals."""
    contacts = await contacts_repo.list_contacts(user_id=user_id)
    return check_identity(
        contacts=contacts,
        reported_number=reported_number,
        claimed_identity=claimed_identity,
        channel=channel,
        metadata_source=metadata_source,
    )
