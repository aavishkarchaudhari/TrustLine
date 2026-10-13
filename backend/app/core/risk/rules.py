"""Scoring rules definitions, config loader, and condition evaluators.

Loads weights, caps, thresholds, and rule specifications from YAML.
Evaluates individual conditions against a Signals object.
Adheres to:
- Rule P3: Voice-spoof is evidence, not a verdict.
- Rule P5: Missing data adds 0 points and appears in missing_data.
- Rule P6: No double counting (new payment destination counted in Request only).
- Rule P7: OTP/password/PIN requests trigger safety overrides.
"""

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
import yaml

from app.core.risk.models import Contribution, SafetyOverride, Signals

DEFAULT_CONFIG_PATH = (
    Path(__file__).resolve().parents[3] / "config" / "risk_weights.yaml"
)


@dataclass
class RiskConfig:
    """In-memory representation of risk weights and scoring configuration."""

    groups: dict[str, int] = field(default_factory=dict)  # group_name -> max_points
    thresholds: dict[str, int] = field(
        default_factory=lambda: {
            "low_max": 24,
            "medium_max": 49,
            "high_max": 74,
        }
    )
    rules: list[dict[str, Any]] = field(default_factory=list)
    overrides: list[dict[str, Any]] = field(default_factory=list)


def load_risk_config(config_path: str | Path | None = None) -> RiskConfig:
    """Load scoring configuration from YAML file or fallback defaults."""
    target_path = Path(config_path) if config_path else DEFAULT_CONFIG_PATH

    if not target_path.exists():
        # Fallback safe defaults if file is not found
        return RiskConfig(
            groups={
                "relationship": 25,
                "request": 30,
                "behavior": 25,
                "channel": 10,
                "voice": 10,
            },
            thresholds={"low_max": 24, "medium_max": 49, "high_max": 74},
            rules=[],
            overrides=[],
        )

    with open(target_path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}

    groups = {
        name: info.get("cap", 25)
        for name, info in data.get("groups", {}).items()
    }
    thresholds = data.get("thresholds", {
        "low_max": 24,
        "medium_max": 49,
        "high_max": 74,
    })
    rules = data.get("rules", [])
    overrides = data.get("overrides", [])

    return RiskConfig(
        groups=groups,
        thresholds=thresholds,
        rules=rules,
        overrides=overrides,
    )


def evaluate_rules(
    signals: Signals,
    config: RiskConfig,
) -> tuple[list[Contribution], list[SafetyOverride], list[str]]:
    """Evaluate signals against rules loaded from configuration.

    Returns:
        contributions: List of Contribution objects triggered
        overrides: List of SafetyOverride objects triggered
        missing_data: List of missing/uncertain data descriptions
    """
    contributions: list[Contribution] = []
    overrides: list[SafetyOverride] = []
    missing_data: list[str] = list(signals.missing_data_items)

    rules_by_id = {r["id"]: r for r in config.rules if "id" in r}
    overrides_by_id = {o["id"]: o for o in config.overrides if "id" in o}

    def add_contrib(rule_id: str, dynamic_points: int | None = None) -> None:
        r = rules_by_id.get(rule_id)
        if not r:
            return
        pts = dynamic_points if dynamic_points is not None else r.get("points", 0)
        contributions.append(
            Contribution(
                rule_id=r["id"],
                group=r.get("group", "general"),
                points=pts,
                reason_code=r.get("reason_code", rule_id.upper()),
                reason_text=r.get("reason_text", ""),
            )
        )

    # ---------------------------------------------------------
    # 1. Relationship / Contact Consistency Rules (Group: relationship)
    # ---------------------------------------------------------
    if signals.no_contacts_available:
        # Rule P5: Missing data adds 0 points
        add_contrib("rule_rel_insufficient_data", dynamic_points=0)
        missing_data.append("No trusted contacts saved (relationship consistency check unavailable)")
    elif signals.number_matches_other_contact:
        # Severe mismatch: number belongs to someone else in the contact list
        add_contrib("rule_rel_match_other_contact")
    elif signals.number_matches_saved_contact and signals.claimed_identity_matches_contact:
        # Consistent caller ID with claimed identity (0 points, consistency only)
        add_contrib("rule_rel_match_saved")
    elif signals.claimed_identity_matches_contact and (signals.number_unknown or not signals.number_matches_saved_contact):
        # Claimed identity is a trusted person, but call comes from an unrecognized number
        add_contrib("rule_rel_unknown_claimed_trusted")
    elif signals.number_unknown or signals.no_claimed_identity:
        # Completely unknown cold caller
        add_contrib("rule_rel_unknown_no_identity")

    # ---------------------------------------------------------
    # 2. Request Sensitivity Rules (Group: request)
    # ---------------------------------------------------------
    if signals.money_transfer_requested:
        add_contrib("rule_req_money_transfer")

    if signals.new_destination:
        # Rule P6: Owned exclusively by Request group to prevent double counting in Behavior
        add_contrib("rule_req_new_destination")

    if signals.unusual_amount:
        add_contrib("rule_req_unusual_amount")

    if signals.confidential_info_requested:
        add_contrib("rule_req_confidential_info")

    # ---------------------------------------------------------
    # 3. Behavioral Anomalies Rules (Group: behavior)
    # ---------------------------------------------------------
    if signals.urgency_detected:
        add_contrib("rule_beh_urgency")

    if signals.secrecy_detected:
        add_contrib("rule_beh_secrecy")

    if signals.threatening_language_detected:
        add_contrib("rule_beh_threatening")

    if signals.unusual_time:
        add_contrib("rule_beh_unusual_time")

    # ---------------------------------------------------------
    # 4. Communication Channel Consistency Rules (Group: channel)
    # ---------------------------------------------------------
    if signals.channel_sudden_change:
        add_contrib("rule_chan_sudden_change")
    if signals.channel_unknown or (
        signals.claimed_identity_matches_contact
        and not signals.channel_is_known
        and not signals.no_contacts_available
    ):
        add_contrib("rule_chan_unknown")

    # ---------------------------------------------------------
    # 5. Voice Authenticity Evidence Rules (Group: voice)
    # ---------------------------------------------------------
    if signals.voice_analyzed:
        if signals.spoof_score is not None and signals.spoof_score > 0.0:
            max_voice_pts = rules_by_id.get("rule_voice_spoof", {}).get("points", 10)
            scaled_pts = max(0, min(max_voice_pts, int(round(signals.spoof_score * max_voice_pts))))
            add_contrib("rule_voice_spoof", dynamic_points=scaled_pts)
    else:
        # Rule P5: Not analyzed adds 0 points and appears in missing data
        missing_data.append("Voice authenticity analysis not performed")

    # ---------------------------------------------------------
    # 6. Safety Overrides (FR-SO-1, FR-SO-3, Rule P7)
    # ---------------------------------------------------------
    if signals.otp_requested:
        ov = overrides_by_id.get("override_otp_request", {})
        overrides.append(
            SafetyOverride(
                rule_id=ov.get("id", "override_otp_request"),
                reason_code=ov.get("reason_code", "OVERRIDE_OTP"),
                reason_text=ov.get(
                    "reason_text",
                    "Caller requested a One-Time Password (OTP). Legitimate banks and family never need your OTP.",
                ),
                mandatory_warning=ov.get("mandatory_warning", True),
            )
        )

    if signals.password_pin_requested:
        ov = overrides_by_id.get("override_password_pin_request", {})
        overrides.append(
            SafetyOverride(
                rule_id=ov.get("id", "override_password_pin_request"),
                reason_code=ov.get("reason_code", "OVERRIDE_PIN_PASSWORD"),
                reason_text=ov.get(
                    "reason_text",
                    "Caller requested a banking password or security PIN. Never disclose security credentials over the phone.",
                ),
                mandatory_warning=ov.get("mandatory_warning", True),
            )
        )

    return contributions, overrides, missing_data
