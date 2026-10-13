"""Unit tests for phone number normalization (core/trust_graph/phone.py)."""

import pytest

from app.core.trust_graph.phone import (
    InvalidPhoneNumberError,
    is_valid_phone_number,
    normalize_phone_number,
)


def test_normalize_standard_indian_number():
    """Standard 10-digit Indian numbers are normalized to E.164 with +91."""
    assert normalize_phone_number("9876543210") == "+919876543210"
    assert normalize_phone_number("98765 43210") == "+919876543210"
    assert normalize_phone_number("98765-43210") == "+919876543210"


def test_normalize_leading_zero():
    """Numbers with leading zero (STD/trunk prefix) are normalized properly."""
    assert normalize_phone_number("09876543210") == "+919876543210"


def test_normalize_already_e164():
    """Already formatted E.164 numbers are preserved."""
    assert normalize_phone_number("+919876543210") == "+919876543210"
    assert normalize_phone_number("+91 98765 43210") == "+919876543210"


def test_normalize_international_numbers():
    """International numbers with + prefix normalize to E.164."""
    assert normalize_phone_number("+12025550123") == "+12025550123"
    assert normalize_phone_number("+44 20 7946 0958") == "+442079460958"


def test_normalize_invalid_number_raises_error():
    """Unparseable or impossible numbers raise InvalidPhoneNumberError."""
    with pytest.raises(InvalidPhoneNumberError):
        normalize_phone_number("123")

    with pytest.raises(InvalidPhoneNumberError):
        normalize_phone_number("not-a-number")

    with pytest.raises(InvalidPhoneNumberError):
        normalize_phone_number("")

    with pytest.raises(InvalidPhoneNumberError):
        normalize_phone_number("   ")


def test_is_valid_phone_number():
    """is_valid_phone_number returns boolean without raising exceptions."""
    assert is_valid_phone_number("+919876543210") is True
    assert is_valid_phone_number("9876543210") is True
    assert is_valid_phone_number("12345") is False
    assert is_valid_phone_number("") is False
