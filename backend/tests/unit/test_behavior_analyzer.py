"""Unit tests for the Behavior Analyzer.

Tests:
- Unusual call timing during late-night hours.
- Normal daytime calls do not trigger unusual time.
- Unusual amount triggers on values >= threshold.
- Rule P9: Provenance is labeled 'default_rule' unless consented baseline exists.
- Relationship and channel anomaly flags.
"""

from datetime import datetime

from app.core.analysis.behavior_analyzer import BehaviorAnalyzer


def test_unusual_time_late_night():
    analyzer = BehaviorAnalyzer()
    # 2:30 AM
    night_dt = datetime(2026, 10, 13, 2, 30, 0)
    res = analyzer.analyze(call_timestamp=night_dt)
    assert res.unusual_time is True
    assert res.unusual_time_label == "default_rule"
    assert "02:30" in res.unusual_time_reason


def test_normal_time_daytime():
    analyzer = BehaviorAnalyzer()
    # 2:30 PM (14:30)
    day_dt = datetime(2026, 10, 13, 14, 30, 0)
    res = analyzer.analyze(call_timestamp=day_dt)
    assert res.unusual_time is False


def test_unusual_amount_threshold():
    analyzer = BehaviorAnalyzer()
    res1 = analyzer.analyze(amount_inr=75000.0)
    assert res1.unusual_amount is True
    assert res1.unusual_amount_label == "default_rule"

    res2 = analyzer.analyze(amount_inr=5000.0)
    assert res2.unusual_amount is False


def test_rule_p9_consented_baseline_label():
    """Rule P9: Never claim a learned baseline unless consented baseline exists."""
    analyzer = BehaviorAnalyzer()
    night_dt = datetime(2026, 10, 13, 1, 0, 0)

    # Without baseline: must be 'default_rule'
    res_no_base = analyzer.analyze(call_timestamp=night_dt, user_baseline_available=False)
    assert res_no_base.unusual_time_label == "default_rule"

    # With consented baseline: labeled 'consented_baseline'
    res_with_base = analyzer.analyze(call_timestamp=night_dt, user_baseline_available=True)
    assert res_with_base.unusual_time_label == "consented_baseline"


def test_relationship_and_channel_anomalies():
    analyzer = BehaviorAnalyzer()
    res = analyzer.analyze(
        number_matches_other_contact=True,
        channel_sudden_change=True,
    )
    assert res.relationship_inconsistency is True
    assert res.channel_change is True
