"""Unit tests for recommendations and verification guidance.

Enforces:
- FR-XV-1: Independent cross-channel verification steps for Medium and above.
- FR-XV-3: Never suggest using details supplied by the caller.
- Rule P4: Never accuse the caller of being a criminal.
"""

from app.core.risk.models import RiskLevel, SafetyOverride
from app.core.risk.recommendations import build_recommendations


def test_recommendations_for_low_level():
    action, steps = build_recommendations(RiskLevel.LOW, [], [])
    assert "No major risk indicators detected" in action
    assert len(steps) > 0


def test_recommendations_for_medium_level():
    action, steps = build_recommendations(RiskLevel.MEDIUM, ["REQ_MONEY_TRANSFER"], [])
    assert "Moderate risk indicators detected" in action
    assert any("saved phone number" in s.lower() for s in steps)


def test_recommendations_for_high_level():
    action, steps = build_recommendations(
        RiskLevel.HIGH, ["REL_NUMBER_UNKNOWN_CLAIMED_TRUSTED", "REQ_MONEY_TRANSFER"], []
    )
    assert "Caution advised" in action
    # Must advise contacting on saved number and never using details supplied by caller
    assert any("previously saved" in s.lower() for s in steps)
    assert any("never send money to unfamiliar" in s.lower() for s in steps)


def test_recommendations_for_critical_override():
    override = SafetyOverride(
        rule_id="override_otp",
        reason_code="OVERRIDE_OTP",
        reason_text="OTP requested",
        mandatory_warning=True,
    )
    action, steps = build_recommendations(RiskLevel.CRITICAL, [], [override])
    assert "STOP IMMEDIATELY" in action
    assert "NEVER ask for your one-time passwords" in action
    # Verify no caller-supplied lines suggested
    assert any("never use any phone number, callback line, or link supplied by the caller" in s.lower() for s in steps)


def test_recommendations_never_accuse_caller_of_crime():
    """Rule P4: Language must not accuse caller of being a criminal."""
    forbidden_words = ["criminal", "thief", "scammer is calling", "you are being robbed"]
    for level in [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL]:
        action, steps = build_recommendations(level, [], [])
        combined_text = (action + " " + " ".join(steps)).lower()
        for word in forbidden_words:
            assert word not in combined_text
