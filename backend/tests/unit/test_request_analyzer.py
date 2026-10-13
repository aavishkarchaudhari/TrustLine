"""Unit tests for the Request Analyzer.

Tests:
- Positive extraction for all request & behavioral signal types.
- Negation handling: ensures negated patterns do not trigger false alarms.
- Benign conversations produce clean results.
- Hinglish pattern extraction.
"""

from app.core.analysis.request_analyzer import RequestAnalyzer


def test_positive_otp_request():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Your account is locked. Please share the 6-digit OTP you received.")
    assert res.otp_request.detected is True
    assert res.otp_request.confidence >= 0.90
    assert "otp" in res.otp_request.evidence_span.lower()


def test_negated_otp_request_not_detected():
    """Negation filter prevents false positive when caller explicitly states not asking."""
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("I am NOT asking for your OTP, please keep it safe.")
    assert res.otp_request.detected is False


def test_positive_password_pin_request():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Tell me your ATM PIN to verify your identity.")
    assert res.password_request.detected is True
    assert res.password_request.confidence >= 0.90


def test_negated_password_request_not_detected():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Never share your ATM PIN with anyone over the phone.")
    assert res.password_request.detected is False


def test_positive_money_transfer_and_amount():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Please transfer ₹25,000 on GPay right away.")
    assert res.money_transfer.detected is True
    assert res.amount_inr == 25000.0


def test_negated_money_transfer_not_detected():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Do not send money or pay anything to that dealer.")
    assert res.money_transfer.detected is False


def test_positive_new_destination():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Don't send to my old account, send to this new UPI ID instead.")
    assert res.new_destination.detected is True


def test_positive_confidential_info():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Please share your PAN card details and card CVV.")
    assert res.confidential_info.detected is True


def test_positive_urgency_and_secrecy():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Do it immediately within 5 minutes and don't tell anyone about this call.")
    assert res.urgency.detected is True
    assert res.secrecy.detected is True


def test_negated_urgency_not_detected():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("There is no urgency, take your time and call me back tomorrow.")
    assert res.urgency.detected is False


def test_positive_threatening_language():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Police will arrest you and your bank account will be blocked.")
    assert res.threatening.detected is True


def test_benign_conversations_are_clean():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Hey dad, I will call you back this evening. Did you have lunch?")
    assert res.money_transfer.detected is False
    assert res.otp_request.detected is False
    assert res.password_request.detected is False
    assert res.urgency.detected is False
    assert res.secrecy.detected is False
    assert res.threatening.detected is False


def test_hinglish_patterns():
    analyzer = RequestAnalyzer()
    res = analyzer.analyze("Bhai naya account number hai, paise bhejo jaldi kisi ko mat batana.")
    assert res.new_destination.detected is True
    assert res.money_transfer.detected is True
    assert res.urgency.detected is True
    assert res.secrecy.detected is True
