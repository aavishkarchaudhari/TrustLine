"""Recommendations and cross-channel verification guidance.

Maps risk level, reason codes, and safety overrides to actionable, safe steps.
Enforces FR-XV-1, FR-XV-2, FR-XV-3, and Rule P4:
- Never suggests using details supplied by the caller.
- Never accuses the caller of being a criminal.
"""

from app.core.risk.models import RiskLevel, SafetyOverride


def build_recommendations(
    level: RiskLevel,
    reason_codes: list[str],
    overrides: list[SafetyOverride],
) -> tuple[str, list[str]]:
    """Generate recommended action and independent verification steps.

    Returns:
        tuple of (recommended_action_string, list_of_verification_steps)
    """
    has_mandatory_warning = any(o.mandatory_warning for o in overrides)

    if has_mandatory_warning or level == RiskLevel.CRITICAL:
        action = (
            "STOP IMMEDIATELY: Do not share any OTP, PIN, password, or transfer funds. "
            "Legitimate organizations and family members will NEVER ask for your one-time passwords or security PINs."
        )
        steps = [
            "End this interaction immediately. Do not provide any verification codes or account details.",
            "Never use any phone number, callback line, or link supplied by the caller.",
            "If you suspect your account is at risk or credentials were shared, contact your bank directly via the official helpline on your card or banking app.",
            "Verify the caller's situation independently by dialing their previously saved number from your contacts.",
        ]
        return action, steps

    if level == RiskLevel.HIGH:
        action = (
            "Caution advised: Significant risk indicators detected. "
            "Do not transfer funds, share documents, or comply with urgent demands until verified."
        )
        steps = [
            "Pause the interaction. Do not rush into making payments or decisions under pressure.",
            "Hang up and call the person back on their previously saved, trusted phone number.",
            "If the caller claims an emergency, reach out to mutual friends or family members to confirm.",
            "If caller claims to represent an institution (e.g. bank or government), verify through official public contact channels only.",
            "Never send money to unfamiliar or newly provided payment details.",
        ]
        return action, steps

    if level == RiskLevel.MEDIUM:
        action = (
            "Moderate risk indicators detected. "
            "Take a moment to confirm the caller's request through an independent channel before proceeding."
        )
        steps = [
            "Verify the request by contacting the person on their known, saved phone number or preferred channel.",
            "If the request involves money or account changes, obtain secondary confirmation from a family member.",
            "Do not rely solely on caller ID or voice similarity, as these can be manipulated.",
        ]
        return action, steps

    # LOW
    action = (
        "No major risk indicators detected. "
        "Standard safety precautions still apply: if unusual payment requests arise, confirm via a saved number."
    )
    steps = [
        "Continue with normal caution.",
        "Remember to never disclose OTPs, banking PINs, or passwords even if the caller seems familiar.",
    ]
    return action, steps
