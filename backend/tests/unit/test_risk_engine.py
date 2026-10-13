"""Unit tests for the Risk Engine core.

Verifies:
- Group caps enforcement.
- Clamping between 0 and 100.
- Safety overrides for OTP, PIN, and password requests.
- Honest numeric score preservation during overrides.
- Missing data zero-point guarantee.
- No field named 'fraud probability' anywhere in output.
"""

from app.core.risk.engine import RiskEngine, assess
from app.core.risk.models import RiskLevel, Signals


def test_clean_signals_produce_zero_score_and_low_level():
    signals = Signals(
        number_matches_saved_contact=True,
        claimed_identity_matches_contact=True,
        channel_is_known=True,
        voice_analyzed=True,
        spoof_score=0.0,
    )
    result = assess(signals)
    assert result.risk_score == 0
    assert result.risk_level == RiskLevel.LOW
    assert result.mandatory_warning is False
    assert len(result.safety_overrides) == 0


def test_per_group_caps_enforced():
    """Request group has rules totaling 10 + 10 + 5 + 8 = 33 points, but cap is 30."""
    signals = Signals(
        money_transfer_requested=True,      # 10
        new_destination=True,              # 10
        unusual_amount=True,               # 5
        confidential_info_requested=True,  # 8
    )
    result = assess(signals)
    assert result.uncapped_group_scores["request"] == 33
    assert result.group_scores["request"] == 30
    assert result.risk_score == 30


def test_overall_score_clamped_to_100():
    """Fire maximum rules across all groups to exceed 100 uncapped."""
    signals = Signals(
        # Relationship (cap 25): other contact match = 25
        number_matches_other_contact=True,
        claimed_identity_matches_contact=True,
        # Request (cap 30): 10 + 10 + 5 + 8 = 33 -> capped 30
        money_transfer_requested=True,
        new_destination=True,
        unusual_amount=True,
        confidential_info_requested=True,
        # Behavior (cap 25): 8 + 8 + 6 + 3 = 25 -> capped 25
        urgency_detected=True,
        secrecy_detected=True,
        threatening_language_detected=True,
        unusual_time=True,
        # Channel (cap 10): 5 + 5 = 10 -> capped 10
        channel_sudden_change=True,
        channel_unknown=True,
        # Voice (cap 10): 1.0 * 10 = 10 -> capped 10
        voice_analyzed=True,
        spoof_score=1.0,
    )
    result = assess(signals)
    # Total capped sum: 25 + 30 + 25 + 10 + 10 = 100
    assert result.risk_score == 100
    assert result.risk_level == RiskLevel.CRITICAL


def test_threshold_levels():
    engine = RiskEngine()

    # Low (0 - 24)
    low_signals = Signals(
        number_unknown=True,
        no_claimed_identity=True,  # +10
        voice_analyzed=True,
        spoof_score=0.0,
    )
    low_res = engine.assess(low_signals)
    assert low_res.risk_score == 10
    assert low_res.risk_level == RiskLevel.LOW

    # Medium (25 - 49)
    med_signals = Signals(
        number_unknown=True,
        claimed_identity_matches_contact=True,  # +20
        unusual_amount=True,                   # +5
        voice_analyzed=True,
        spoof_score=0.0,
    )
    med_res = engine.assess(med_signals)
    assert med_res.risk_score == 25
    assert med_res.risk_level == RiskLevel.MEDIUM

    # High (50 - 74)
    high_signals = Signals(
        number_unknown=True,
        claimed_identity_matches_contact=True,  # +20
        money_transfer_requested=True,          # +10
        new_destination=True,                  # +10
        urgency_detected=True,                 # +8
        unusual_time=True,                     # +3
        voice_analyzed=True,
        spoof_score=0.0,
    )
    high_res = engine.assess(high_signals)
    assert high_res.risk_score == 51
    assert high_res.risk_level == RiskLevel.HIGH


def test_safety_override_otp_preserves_honest_numeric_score():
    """FR-SO-1 & FR-SO-3: OTP request forces Critical and mandatory_warning, numeric score remains honest."""
    signals = Signals(
        number_matches_saved_contact=True,
        claimed_identity_matches_contact=True,
        otp_requested=True,  # override only!
        voice_analyzed=True,
        spoof_score=0.0,
    )
    result = assess(signals)
    assert result.risk_score == 0  # Honest numeric score
    assert result.risk_level == RiskLevel.CRITICAL  # Overridden level
    assert result.mandatory_warning is True
    assert len(result.safety_overrides) == 1
    assert result.safety_overrides[0].reason_code == "OVERRIDE_OTP"


def test_safety_override_password_pin():
    signals = Signals(password_pin_requested=True)
    result = assess(signals)
    assert result.mandatory_warning is True
    assert result.risk_level == RiskLevel.CRITICAL
    assert any(o.reason_code == "OVERRIDE_PIN_PASSWORD" for o in result.safety_overrides)


def test_missing_data_zero_points_guarantee():
    """Rule P5: Missing data adds 0 points and appears in missing_data list."""
    signals = Signals(
        no_contacts_available=True,
        voice_analyzed=False,
    )
    result = assess(signals)
    assert result.risk_score == 0
    assert "No trusted contacts saved (relationship consistency check unavailable)" in result.missing_data
    assert "Voice authenticity analysis not performed" in result.missing_data


def test_no_probability_language_in_result_dictionary():
    """Rule P1: Never name a field, key, or value 'fraud probability' or 'chance of fraud'."""
    signals = Signals(money_transfer_requested=True)
    result = assess(signals)
    res_dict = result.to_dict()

    forbidden_terms = ["fraud_probability", "fraud_chance", "probability_of_fraud", "chance_of_fraud"]
    for key in res_dict.keys():
        for term in forbidden_terms:
            assert term not in key.lower()

    assert "risk_score" in res_dict
    assert "risk_level" in res_dict
