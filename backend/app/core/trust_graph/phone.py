"""Phone number normalization to canonical E.164.

Uses the phonenumbers library. Belongs to core/ and contains no web/db dependencies.
"""

import phonenumbers
from phonenumbers import NumberParseException, PhoneNumberFormat


class InvalidPhoneNumberError(ValueError):
    """Raised when a phone number cannot be parsed or validated."""


def normalize_phone_number(raw_number: str, default_region: str = "IN") -> str:
    """Parse and normalize a phone number into canonical E.164 format.

    Examples:
        - "98765 43210" with default "IN" -> "+919876543210"
        - "09876543210" with default "IN" -> "+919876543210"
        - "+1 (555) 234-5678" -> "+15552345678"

    Raises:
        InvalidPhoneNumberError: If the number is blank, unparseable, or invalid.
    """
    if not raw_number or not raw_number.strip():
        raise InvalidPhoneNumberError("Phone number cannot be empty.")

    cleaned = raw_number.strip()
    try:
        parsed = phonenumbers.parse(cleaned, default_region)
    except NumberParseException as exc:
        raise InvalidPhoneNumberError(
            f"Cannot parse phone number '{cleaned}': {exc}"
        ) from exc

    if not phonenumbers.is_possible_number(parsed) or not phonenumbers.is_valid_number(
        parsed
    ):
        raise InvalidPhoneNumberError(
            f"Phone number '{cleaned}' is not a valid number."
        )

    return phonenumbers.format_number(parsed, PhoneNumberFormat.E164)


def is_valid_phone_number(raw_number: str, default_region: str = "IN") -> bool:
    """Return True if the number can be parsed and validated as an E.164 number."""
    try:
        normalize_phone_number(raw_number, default_region=default_region)
        return True
    except InvalidPhoneNumberError:
        return False
