"""Unit tests for caller identity checks (core/trust_graph/identity_check.py).

Verifies signals required by PRD FR-TG-3, FR-TG-4, and FR-TG-6.
Ensures Rule P2: a number match is NEVER reported as independent verification.
"""

from app.core.trust_graph.identity_check import check_identity

SAMPLE_CONTACTS = [
    {
        "contact_id": "c-father",
        "display_name": "Father",
        "relationship": "Father",
        "verified_numbers": ["+919876543210"],
        "preferred_channels": ["cellular_call"],
    },
    {
        "contact_id": "c-uncle",
        "display_name": "Uncle Rajesh",
        "relationship": "Uncle",
        "verified_numbers": ["+919876543219"],
        "preferred_channels": ["whatsapp"],
    },
]


def test_exact_match_number_and_identity():
    """Reported number and claimed identity match the same saved contact."""
    signals = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919876543210",
        claimed_identity="Father",
        channel="cellular_call",
    )

    assert signals.number_matches_saved_contact is True
    assert signals.claimed_identity_matches_contact is True
    assert signals.number_matches_other_contact is False
    assert signals.channel_is_known is True
    assert signals.insufficient_data is False
    assert signals.matched_contact_id == "c-father"

    # CRITICAL RULE P2: Number match is NEVER independent verification
    assert signals.identity_independently_verified is False


def test_number_formatting_variants():
    """Different formatting of the same number still matches correctly."""
    signals = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="09876543210",  # leading zero format
        claimed_identity="Father",
        channel="cellular_call",
    )
    assert signals.number_matches_saved_contact is True
    assert signals.identity_independently_verified is False

    signals_spaces = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="98765 43210",  # spaced format
        claimed_identity="Father",
    )
    assert signals_spaces.number_matches_saved_contact is True
    assert signals_spaces.identity_independently_verified is False


def test_number_matches_different_contact():
    """FR-TG-6: Number belongs to a contact other than the one claimed."""
    # Caller claims to be Father, but number belongs to Uncle Rajesh
    signals = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919876543219",  # Uncle Rajesh's number
        claimed_identity="Father",
    )

    assert signals.number_matches_saved_contact is False
    assert signals.claimed_identity_matches_contact is True
    assert signals.number_matches_other_contact is True
    assert signals.matched_contact_id == "c-uncle"
    assert signals.matched_contact_name == "Uncle Rajesh"
    assert signals.identity_independently_verified is False


def test_unknown_number_claims_known_identity():
    """Caller claims a known identity (Father) from an unrecognized number."""
    signals = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919999999999",
        claimed_identity="Father",
    )

    assert signals.number_matches_saved_contact is False
    assert signals.claimed_identity_matches_contact is True
    assert signals.number_matches_other_contact is False
    assert signals.identity_independently_verified is False


def test_unknown_caller_and_identity():
    """Neither number nor claimed identity matches any contact."""
    signals = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919999999999",
        claimed_identity="Bank Representative",
    )

    assert signals.number_matches_saved_contact is False
    assert signals.claimed_identity_matches_contact is False
    assert signals.number_matches_other_contact is False
    assert signals.insufficient_data is False
    assert signals.identity_independently_verified is False


def test_no_contacts_returns_insufficient_data():
    """User with zero saved contacts returns insufficient_data = True."""
    signals = check_identity(
        contacts=[],
        reported_number="+919876543210",
        claimed_identity="Father",
    )

    assert signals.insufficient_data is True
    assert signals.number_matches_saved_contact is False
    assert signals.claimed_identity_matches_contact is False
    assert signals.identity_independently_verified is False


def test_channel_consistency():
    """Channel consistency matches contact preferred channel."""
    # Father prefers cellular_call, not telegram
    signals_cell = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919876543210",
        claimed_identity="Father",
        channel="cellular_call",
    )
    assert signals_cell.channel_is_known is True

    signals_telegram = check_identity(
        contacts=SAMPLE_CONTACTS,
        reported_number="+919876543210",
        claimed_identity="Father",
        channel="telegram",
    )
    assert signals_telegram.channel_is_known is False
