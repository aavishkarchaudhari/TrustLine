"""Core Risk Engine implementation.

Calculates an explainable 0-100 risk score, applies per-group caps,
determines risk levels, processes safety overrides, and assembles
actionable verification recommendations.
Framework-free, pure Python.
"""

from pathlib import Path

from app.core.risk.models import (
    AssessmentResult,
    RiskLevel,
    Signals,
)
from app.core.risk.recommendations import build_recommendations
from app.core.risk.rules import RiskConfig, evaluate_rules, load_risk_config


class RiskEngine:
    """Deterministic, rule-based Risk Engine with group caps and safety overrides."""

    def __init__(self, config_path: str | Path | None = None) -> None:
        self.config = load_risk_config(config_path)

    def assess(
        self,
        signals: Signals,
        override_config: RiskConfig | None = None,
    ) -> AssessmentResult:
        """Assess input signals and produce an honest, explainable AssessmentResult.

        Guarantees:
        - Score is clamped between 0 and 100.
        - Per-group caps are strictly enforced.
        - Missing/unavailable data contributes 0 points and appears in missing_data.
        - OTP / PIN / Password requests trigger safety overrides forcing Critical
          level and mandatory_warning, while preserving the honest numeric score.
        - Overrides persist across verification reassessments.
        """
        active_config = override_config or self.config

        # 1. Evaluate individual rules
        contributions, safety_overrides, missing_data = evaluate_rules(
            signals, active_config
        )

        # 2. Compute group scores and apply per-group caps
        uncapped_group_scores: dict[str, int] = {
            group: 0 for group in active_config.groups
        }
        for c in contributions:
            uncapped_group_scores[c.group] = (
                uncapped_group_scores.get(c.group, 0) + c.points
            )

        group_scores: dict[str, int] = {}
        for group, uncapped_pts in uncapped_group_scores.items():
            cap = active_config.groups.get(group, 25)
            # Group score cannot exceed the group cap or be negative
            group_scores[group] = max(0, min(uncapped_pts, cap))

        # 3. Sum capped scores and clamp to [0, 100]
        raw_total = sum(group_scores.values())
        clamped_score = max(0, min(100, raw_total))

        # 4. Map numeric score to initial risk level
        thresholds = active_config.thresholds
        low_max = thresholds.get("low_max", 24)
        medium_max = thresholds.get("medium_max", 49)
        high_max = thresholds.get("high_max", 74)

        if clamped_score <= low_max:
            computed_level = RiskLevel.LOW
        elif clamped_score <= medium_max:
            computed_level = RiskLevel.MEDIUM
        elif clamped_score <= high_max:
            computed_level = RiskLevel.HIGH
        else:
            computed_level = RiskLevel.CRITICAL

        # 5. Apply safety overrides (FR-SO-1, FR-SO-3, Rule P7)
        mandatory_warning = any(o.mandatory_warning for o in safety_overrides)
        if mandatory_warning:
            # Overrides force risk level to Critical, but honest score is preserved
            final_level = RiskLevel.CRITICAL
        else:
            final_level = computed_level

        # 6. Build recommended action and verification steps
        reason_codes = [c.reason_code for c in contributions]
        recommended_action, verification_steps = build_recommendations(
            final_level, reason_codes, safety_overrides
        )

        return AssessmentResult(
            risk_score=clamped_score,
            risk_level=final_level,
            contributions=contributions,
            group_scores=group_scores,
            uncapped_group_scores=uncapped_group_scores,
            missing_data=missing_data,
            safety_overrides=safety_overrides,
            mandatory_warning=mandatory_warning,
            recommended_action=recommended_action,
            verification_steps=verification_steps,
        )


# Global module-level convenience function
_default_engine = RiskEngine()


def assess(
    signals: Signals,
    config: RiskConfig | str | Path | None = None,
) -> AssessmentResult:
    """Convenience function to run risk assessment on a Signals object."""
    if isinstance(config, RiskConfig):
        return _default_engine.assess(signals, override_config=config)
    if config is not None:
        engine = RiskEngine(config_path=config)
        return engine.assess(signals)
    return _default_engine.assess(signals)
