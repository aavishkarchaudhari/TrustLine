"""Identity check logic for caller and contact consistency.

Produces separate, transparent signals. A phone number match is NEVER
treated as independent verification (Rule P2, FR-TG-4).
Belongs to core/ — framework-free.
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from app.core.trust_graph.phone import InvalidPhoneNumberError, normalize_phone_number


@dataclass
class IdentitySignals:
    """Structured identity consistency signals emitted by the Trust Graph."""

    number_matches_saved_contact: bool = False
    claimed_identity_matches_contact: bool = False
    number_matches_other_contact: bool = False
    channel_is_known: bool = False
    identity_independently_verified: bool = False  # NEVER True from number match alone
    metadata_source: str = "user_entered"
    verification_age_days: int | None = None
    insufficient_data: bool = False
    matched_contact_id: str | None = None
    matched_contact_name: str | None = None
    notes: list[str] = field(default_factory=list)


def check_identity(
    contacts: list[dict[str, Any]],
    reported_number: str | None = None,
    claimed_identity: str | None = None,
    channel: str | None = None,
    metadata_source: str = "user_entered",
) -> IdentitySignals:
    """Compare interaction details against the user's trusted contacts.

    Returns separate, non-conflated signals according to PRD FR-TG-3 and FR-TG-6.
    """
    if not contacts:
        return IdentitySignals(
            insufficient_data=True,
            metadata_source=metadata_source,
            identity_independently_verified=False,
            notes=["No trusted contacts saved for this user."],
        )

    # 1. Normalize reported number if provided
    normalized_reported: str | None = None
    if reported_number and reported_number.strip():
        try:
            normalized_reported = normalize_phone_number(reported_number.strip())
        except InvalidPhoneNumberError:
            # Cannot normalize — will not match any normalized E.164 numbers
            normalized_reported = None

    # 2. Check claimed identity against contacts
    claimed_matches: list[dict[str, Any]] = []
    if claimed_identity and claimed_identity.strip():
        q = claimed_identity.strip().lower()
        for c in contacts:
            name = (c.get("display_name") or "").lower()
            rel = (c.get("relationship") or "").lower()
            if q == name or q == rel or q in name:
                claimed_matches.append(c)

    claimed_identity_matches_contact = len(claimed_matches) > 0

    # 3. Check number against contacts
    number_matches: list[dict[str, Any]] = []
    if normalized_reported:
        for c in contacts:
            for saved_num in c.get("verified_numbers", []):
                try:
                    norm_saved = normalize_phone_number(saved_num)
                except InvalidPhoneNumberError:
                    norm_saved = saved_num.strip()
                if norm_saved == normalized_reported:
                    number_matches.append(c)
                    break

    # 4. Synthesize consistency signals
    number_matches_saved_contact = False
    number_matches_other_contact = False
    active_contact: dict[str, Any] | None = None
    notes: list[str] = []

    if claimed_identity and claimed_identity.strip():
        if claimed_matches and number_matches:
            # Check if any claimed contact is among the number matches
            claimed_ids = {
                c.get("contact_id") for c in claimed_matches if c.get("contact_id")
            }
            matched_both = [
                c for c in number_matches if c.get("contact_id") in claimed_ids
            ]
            if matched_both:
                number_matches_saved_contact = True
                active_contact = matched_both[0]
                notes.append(
                    "Number matches the saved contact for the claimed identity."
                )
            else:
                # FR-TG-6: Number matches a DIFFERENT contact than claimed
                number_matches_other_contact = True
                active_contact = number_matches[0]
                notes.append(
                    f"Number matches contact '{active_contact.get('display_name')}', "
                    f"which differs from claimed identity '{claimed_identity}'."
                )
        elif number_matches and not claimed_matches:
            # Number is known, but claimed identity is not found or differs
            number_matches_other_contact = True
            active_contact = number_matches[0]
            notes.append(
                f"Number matches '{active_contact.get('display_name')}', but "
                f"claimed identity '{claimed_identity}' was not recognized."
            )
        elif claimed_matches and not number_matches:
            notes.append(
                "Claimed identity matches a contact, but number is unrecognized."
            )
        else:
            notes.append(
                "Neither claimed identity nor caller number matched "
                "any trusted contact."
            )
    else:
        # No claimed identity specified — pure number lookup
        if number_matches:
            number_matches_saved_contact = True
            active_contact = number_matches[0]
            notes.append(
                f"Number matches saved contact '{active_contact.get('display_name')}'."
            )
        else:
            notes.append("Caller number is unrecognized.")

    # 5. Channel consistency check
    channel_is_known = False
    if active_contact and channel and channel.strip():
        c_norm = channel.strip().lower()
        preferred = [ch.lower() for ch in active_contact.get("preferred_channels", [])]
        channel_is_known = c_norm in preferred

    # 6. Verification age calculation
    verification_age_days: int | None = None
    if active_contact and active_contact.get("last_verified_at"):
        last_v = active_contact["last_verified_at"]
        if isinstance(last_v, datetime):
            now = datetime.now(timezone.utc)
            if last_v.tzinfo is None:
                last_v = last_v.replace(tzinfo=timezone.utc)
            verification_age_days = max(0, (now - last_v).days)

    return IdentitySignals(
        number_matches_saved_contact=number_matches_saved_contact,
        claimed_identity_matches_contact=claimed_identity_matches_contact,
        number_matches_other_contact=number_matches_other_contact,
        channel_is_known=channel_is_known,
        # Enforce Rule P2: NEVER set to True by caller number match
        identity_independently_verified=False,
        metadata_source=metadata_source,
        verification_age_days=verification_age_days,
        insufficient_data=False,
        matched_contact_id=active_contact.get("contact_id") if active_contact else None,
        matched_contact_name=(
            active_contact.get("display_name") if active_contact else None
        ),
        notes=notes,
    )
