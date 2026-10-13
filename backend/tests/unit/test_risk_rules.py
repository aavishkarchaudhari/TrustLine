"""Unit tests for individual risk scoring rules.

Ensures:
- At least one unit test per rule.
- Missing data contributes 0 points.
- No double counting across groups.
- Scaled voice spoof points.
"""

from app.core.risk.models import Signals
from app.core.risk.rules import evaluate_rules, load_risk_config


def test_rule_rel_match_saved():
    config = load_risk_config()
    signals = Signals(
        number_matches_saved_contact=True,
        claimed_identity_matches_contact=True,
        number_matches_other_contact=False,
    )
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REL_NUMBER_MATCHES_SAVED_CONTACT" in codes
    assert codes["REL_NUMBER_MATCHES_SAVED_CONTACT"] == 0


def test_rule_rel_unknown_claimed_trusted():
    config = load_risk_config()
    signals = Signals(
        number_unknown=True,
        claimed_identity_matches_contact=True,
        number_matches_other_contact=False,
    )
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REL_NUMBER_UNKNOWN_CLAIMED_TRUSTED" in codes
    assert codes["REL_NUMBER_UNKNOWN_CLAIMED_TRUSTED"] == 20


def test_rule_rel_match_other_contact():
    config = load_risk_config()
    signals = Signals(
        number_matches_other_contact=True,
        claimed_identity_matches_contact=True,
    )
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REL_NUMBER_MATCHES_OTHER_CONTACT" in codes
    assert codes["REL_NUMBER_MATCHES_OTHER_CONTACT"] == 25


def test_rule_rel_unknown_no_identity():
    config = load_risk_config()
    signals = Signals(
        number_unknown=True,
        no_claimed_identity=True,
    )
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REL_NUMBER_UNKNOWN_NO_IDENTITY" in codes
    assert codes["REL_NUMBER_UNKNOWN_NO_IDENTITY"] == 10


def test_rule_rel_insufficient_data():
    config = load_risk_config()
    signals = Signals(no_contacts_available=True)
    contributions, _, missing_data = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REL_INSUFFICIENT_CONTACT_DATA" in codes
    assert codes["REL_INSUFFICIENT_CONTACT_DATA"] == 0
    assert any("No trusted contacts saved" in m for m in missing_data)


def test_rule_req_money_transfer():
    config = load_risk_config()
    signals = Signals(money_transfer_requested=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REQ_MONEY_TRANSFER" in codes
    assert codes["REQ_MONEY_TRANSFER"] == 10


def test_rule_req_new_destination_no_double_counting():
    """Rule P6: new payment destination is scored in Request only, never in Behavior."""
    config = load_risk_config()
    signals = Signals(new_destination=True)
    contributions, _, _ = evaluate_rules(signals, config)
    req_contribs = [c for c in contributions if c.reason_code == "REQ_NEW_DESTINATION"]
    assert len(req_contribs) == 1
    assert req_contribs[0].group == "request"
    assert req_contribs[0].points == 10
    beh_contribs = [c for c in contributions if c.group == "behavior"]
    assert len(beh_contribs) == 0


def test_rule_req_unusual_amount():
    config = load_risk_config()
    signals = Signals(unusual_amount=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REQ_UNUSUAL_AMOUNT" in codes
    assert codes["REQ_UNUSUAL_AMOUNT"] == 5


def test_rule_req_confidential_info():
    config = load_risk_config()
    signals = Signals(confidential_info_requested=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "REQ_CONFIDENTIAL_INFO" in codes
    assert codes["REQ_CONFIDENTIAL_INFO"] == 8


def test_rule_beh_urgency():
    config = load_risk_config()
    signals = Signals(urgency_detected=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "BEH_URGENCY_LANGUAGE" in codes
    assert codes["BEH_URGENCY_LANGUAGE"] == 8


def test_rule_beh_secrecy():
    config = load_risk_config()
    signals = Signals(secrecy_detected=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "BEH_SECRECY_LANGUAGE" in codes
    assert codes["BEH_SECRECY_LANGUAGE"] == 8


def test_rule_beh_threatening():
    config = load_risk_config()
    signals = Signals(threatening_language_detected=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "BEH_THREATENING_LANGUAGE" in codes
    assert codes["BEH_THREATENING_LANGUAGE"] == 6


def test_rule_beh_unusual_time():
    config = load_risk_config()
    signals = Signals(unusual_time=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "BEH_UNUSUAL_TIME" in codes
    assert codes["BEH_UNUSUAL_TIME"] == 3


def test_rule_chan_unknown():
    config = load_risk_config()
    signals = Signals(
        claimed_identity_matches_contact=True,
        channel_is_known=False,
        channel_sudden_change=False,
    )
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "CHAN_UNKNOWN_FOR_CONTACT" in codes
    assert codes["CHAN_UNKNOWN_FOR_CONTACT"] == 5


def test_rule_chan_sudden_change():
    config = load_risk_config()
    signals = Signals(channel_sudden_change=True)
    contributions, _, _ = evaluate_rules(signals, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "CHAN_SUDDEN_CHANGE" in codes
    assert codes["CHAN_SUDDEN_CHANGE"] == 5


def test_rule_voice_spoof_scaled_and_unanalyzed():
    config = load_risk_config()

    # 1. When voice is analyzed with 0.8 spoof score
    signals_analyzed = Signals(voice_analyzed=True, spoof_score=0.8)
    contributions, _, missing_data = evaluate_rules(signals_analyzed, config)
    codes = {c.reason_code: c.points for c in contributions}
    assert "VOICE_SPOOF_SIGNAL" in codes
    assert codes["VOICE_SPOOF_SIGNAL"] == 8  # 0.8 * 10
    assert "Voice authenticity analysis not performed" not in missing_data

    # 2. When voice is unanalyzed: 0 points and added to missing_data
    signals_unanalyzed = Signals(voice_analyzed=False, spoof_score=None)
    contributions2, _, missing_data2 = evaluate_rules(signals_unanalyzed, config)
    codes2 = {c.reason_code: c.points for c in contributions2}
    assert "VOICE_SPOOF_SIGNAL" not in codes2
    assert "Voice authenticity analysis not performed" in missing_data2
