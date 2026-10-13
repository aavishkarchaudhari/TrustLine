"""Behavior Analyzer: evaluates behavioral and contextual anomalies.

Checks:
- Unusual call timing (Rule P9: labeled 'default_rule' unless consented baseline exists).
- Unusual amount (Rule P9: labeled 'default_rule' unless consented baseline exists).
- Relationship and channel anomalies.
Enforces FR-BH-2, FR-BH-3, FR-BH-4:
- Never claims to have 'learned' a user's normal behavior without consented baseline.
- Clarifies that unusual time or new numbers are risk signals, not proof of fraud.
Framework-free, pure Python.
"""

from dataclasses import dataclass
from datetime import datetime, time
from pathlib import Path
from typing import Any
import yaml

DEFAULT_PATTERNS_PATH = (
    Path(__file__).resolve().parents[3] / "config" / "patterns.yaml"
)


@dataclass
class BehaviorAnalysisResult:
    """Structured output from behavior and context anomaly analysis."""

    unusual_time: bool = False
    unusual_time_label: str = "default_rule"
    unusual_time_reason: str | None = None

    unusual_amount: bool = False
    unusual_amount_label: str = "default_rule"
    unusual_amount_reason: str | None = None

    relationship_inconsistency: bool = False
    channel_change: bool = False

    limitation_notice: str = (
        "Contextual signals such as unusual time or a new number are risk indicators, "
        "not proof of fraud (Rule P9, FR-BH-4)."
    )

    def to_dict(self) -> dict[str, Any]:
        """Convert behavior analysis result to standard dictionary."""
        return {
            "unusual_time": self.unusual_time,
            "unusual_time_label": self.unusual_time_label,
            "unusual_time_reason": self.unusual_time_reason,
            "unusual_amount": self.unusual_amount,
            "unusual_amount_label": self.unusual_amount_label,
            "unusual_amount_reason": self.unusual_amount_reason,
            "relationship_inconsistency": self.relationship_inconsistency,
            "channel_change": self.channel_change,
            "limitation_notice": self.limitation_notice,
        }


class BehaviorAnalyzer:
    """Evaluates contextual interaction anomalies with explicit provenance."""

    def __init__(self, config_path: str | Path | None = None) -> None:
        target_path = Path(config_path) if config_path else DEFAULT_PATTERNS_PATH
        if target_path.exists():
            with open(target_path, "r", encoding="utf-8") as f:
                self.config = yaml.safe_load(f) or {}
        else:
            self.config = {}

        defaults = self.config.get("behavior_defaults", {})
        time_cfg = defaults.get("unusual_time", {})
        self.night_start = int(time_cfg.get("night_start_hour", 23))
        self.night_end = int(time_cfg.get("night_end_hour", 6))
        self.time_label = str(time_cfg.get("provenance", "default_rule"))

        amount_cfg = defaults.get("unusual_amount", {})
        self.amount_threshold = float(amount_cfg.get("threshold_inr", 50000.0))
        self.amount_label = str(amount_cfg.get("provenance", "default_rule"))

    def analyze(
        self,
        call_timestamp: datetime | str | None = None,
        amount_inr: float | None = None,
        number_matches_other_contact: bool = False,
        claimed_identity_mismatch: bool = False,
        channel_is_known: bool = True,
        channel_sudden_change: bool = False,
        user_baseline_available: bool = False,
    ) -> BehaviorAnalysisResult:
        """Analyze contextual interaction details.

        Rule P9: Never claims a learned baseline unless user_baseline_available is True.
        """
        # 1. Unusual Time Evaluation
        unusual_time = False
        time_reason: str | None = None
        time_provenance = "consented_baseline" if user_baseline_available else self.time_label

        if call_timestamp:
            dt = (
                call_timestamp
                if isinstance(call_timestamp, datetime)
                else _parse_iso_timestamp(call_timestamp)
            )
            if dt:
                hour = dt.hour
                # Check if hour is in late night window (e.g. >= 23 or < 6)
                if hour >= self.night_start or hour < self.night_end:
                    unusual_time = True
                    time_reason = (
                        f"Call received at {dt.strftime('%H:%M')} during night hours "
                        f"({self.night_start:02d}:00 - {self.night_end:02d}:00)."
                    )

        # 2. Unusual Amount Evaluation
        unusual_amount = False
        amount_reason: str | None = None
        amount_provenance = (
            "consented_baseline" if user_baseline_available else self.amount_label
        )

        if amount_inr is not None and amount_inr >= self.amount_threshold:
            unusual_amount = True
            amount_reason = (
                f"Requested amount ₹{amount_inr:,.2f} meets or exceeds "
                f"default high-risk threshold ₹{self.amount_threshold:,.2f}."
            )

        # 3. Relationship & Channel Inconsistencies
        rel_inconsistency = number_matches_other_contact or claimed_identity_mismatch
        chan_change = channel_sudden_change or (not channel_is_known)

        return BehaviorAnalysisResult(
            unusual_time=unusual_time,
            unusual_time_label=time_provenance,
            unusual_time_reason=time_reason,
            unusual_amount=unusual_amount,
            unusual_amount_label=amount_provenance,
            unusual_amount_reason=amount_reason,
            relationship_inconsistency=rel_inconsistency,
            channel_change=chan_change,
        )


def _parse_iso_timestamp(ts_str: str) -> datetime | None:
    """Safely parse standard ISO timestamps."""
    try:
        return datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
    except (ValueError, TypeError):
        return None
