"""Data models for the Risk Engine core.

Framework-free domain models for signals, rule contributions,
safety overrides, and assessment results.
Adheres to Rule P1: score is a 0-100 risk score, never named 'fraud probability'.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class RiskLevel(str, Enum):
    """Categorical risk levels based on calibrated score thresholds or overrides."""

    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


@dataclass
class Contribution:
    """Individual rule contribution to the overall risk score."""

    rule_id: str
    group: str
    points: int
    reason_code: str
    reason_text: str


@dataclass
class SafetyOverride:
    """Critical safety override triggered by sensitive credential requests."""

    rule_id: str
    reason_code: str
    reason_text: str
    mandatory_warning: bool = True


@dataclass
class Signals:
    """Structured input signals aggregated across Trust Graph, Analyzers, and Audio.

    Missing or unavailable signals must have their flag set or value as None.
    Missing signals contribute 0 points to the risk score (Rule P5).
    """

    # Identity & Trust Graph signals
    number_matches_saved_contact: bool = False
    claimed_identity_matches_contact: bool = False
    number_matches_other_contact: bool = False
    number_unknown: bool = False
    no_claimed_identity: bool = False
    channel_is_known: bool = True
    channel_unknown: bool = False
    channel_sudden_change: bool = False
    no_contacts_available: bool = False
    identity_independently_verified: bool = False

    # Request Analyzer signals
    money_transfer_requested: bool = False
    new_destination: bool = False
    unusual_amount: bool = False
    confidential_info_requested: bool = False
    otp_requested: bool = False
    password_pin_requested: bool = False

    # Behavior Analyzer signals
    urgency_detected: bool = False
    secrecy_detected: bool = False
    threatening_language_detected: bool = False
    unusual_time: bool = False

    # Audio / Spoof signals
    voice_analyzed: bool = False
    spoof_score: float | None = None  # 0.0 to 1.0 if analyzed, else None

    # Verification signals (Phase 7 support)
    verification_succeeded: bool | None = None

    # Explicit missing / uncertain metadata
    missing_data_items: list[str] = field(default_factory=list)


@dataclass
class AssessmentResult:
    """Complete output of the Risk Engine assessment.

    Rule P1 strictly enforced: contains risk_score (0-100), never fraud probability.
    """

    risk_score: int  # 0-100 clamped honest numeric score
    risk_level: RiskLevel
    contributions: list[Contribution] = field(default_factory=list)
    group_scores: dict[str, int] = field(default_factory=dict)
    uncapped_group_scores: dict[str, int] = field(default_factory=dict)
    missing_data: list[str] = field(default_factory=list)
    safety_overrides: list[SafetyOverride] = field(default_factory=list)
    mandatory_warning: bool = False
    recommended_action: str = ""
    verification_steps: list[str] = field(default_factory=list)
    limitations_notice: str = (
        "Caller ID can be spoofed; voice detection is not conclusive proof. "
        "Always verify independently through a trusted channel before acting."
    )

    def to_dict(self) -> dict[str, Any]:
        """Convert result to standard dictionary representation."""
        return {
            "risk_score": self.risk_score,
            "risk_level": self.risk_level.value,
            "contributions": [
                {
                    "rule_id": c.rule_id,
                    "group": c.group,
                    "points": c.points,
                    "reason_code": c.reason_code,
                    "reason_text": c.reason_text,
                }
                for c in self.contributions
            ],
            "group_scores": self.group_scores,
            "uncapped_group_scores": self.uncapped_group_scores,
            "missing_data": self.missing_data,
            "safety_overrides": [
                {
                    "rule_id": o.rule_id,
                    "reason_code": o.reason_code,
                    "reason_text": o.reason_text,
                    "mandatory_warning": o.mandatory_warning,
                }
                for o in self.safety_overrides
            ],
            "mandatory_warning": self.mandatory_warning,
            "recommended_action": self.recommended_action,
            "verification_steps": self.verification_steps,
            "limitations_notice": self.limitations_notice,
        }
