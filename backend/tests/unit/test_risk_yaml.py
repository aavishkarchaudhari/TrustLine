"""Test verifying that YAML configuration changes alter score without code modifications."""

import tempfile
from pathlib import Path
import yaml

from app.core.risk.engine import RiskEngine
from app.core.risk.models import Signals


def test_yaml_weight_change_alters_score_without_code_changes():
    """Verify that editing rule points in a YAML config changes the computed score."""
    sample_yaml = {
        "groups": {
            "request": {"cap": 30},
        },
        "thresholds": {
            "low_max": 24,
            "medium_max": 49,
            "high_max": 74,
        },
        "rules": [
            {
                "id": "rule_req_money_transfer",
                "group": "request",
                "points": 10,  # Baseline points
                "reason_code": "REQ_MONEY_TRANSFER",
                "reason_text": "Money transfer requested",
            }
        ],
        "overrides": [],
    }

    signals = Signals(money_transfer_requested=True)

    with tempfile.TemporaryDirectory() as tmp_dir:
        config_file = Path(tmp_dir) / "test_weights.yaml"

        # 1. Run with 10 points
        config_file.write_text(yaml.dump(sample_yaml), encoding="utf-8")
        engine_v1 = RiskEngine(config_path=config_file)
        result_v1 = engine_v1.assess(signals)
        assert result_v1.risk_score == 10

        # 2. Modify YAML to 22 points without changing any Python code
        sample_yaml["rules"][0]["points"] = 22
        config_file.write_text(yaml.dump(sample_yaml), encoding="utf-8")
        engine_v2 = RiskEngine(config_path=config_file)
        result_v2 = engine_v2.assess(signals)
        assert result_v2.risk_score == 22


def test_yaml_group_cap_change_alters_capped_score():
    """Verify that changing group caps in YAML changes the capped score."""
    sample_yaml = {
        "groups": {
            "request": {"cap": 15},  # Custom lower cap
        },
        "thresholds": {
            "low_max": 24,
            "medium_max": 49,
            "high_max": 74,
        },
        "rules": [
            {
                "id": "rule_req_money_transfer",
                "group": "request",
                "points": 10,
                "reason_code": "REQ_MONEY_TRANSFER",
                "reason_text": "Money transfer requested",
            },
            {
                "id": "rule_req_new_destination",
                "group": "request",
                "points": 10,
                "reason_code": "REQ_NEW_DESTINATION",
                "reason_text": "New destination requested",
            },
        ],
        "overrides": [],
    }

    signals = Signals(money_transfer_requested=True, new_destination=True)

    with tempfile.TemporaryDirectory() as tmp_dir:
        config_file = Path(tmp_dir) / "test_cap.yaml"
        config_file.write_text(yaml.dump(sample_yaml), encoding="utf-8")
        engine = RiskEngine(config_path=config_file)
        result = engine.assess(signals)

        # Uncapped is 20, but cap is 15
        assert result.uncapped_group_scores["request"] == 20
        assert result.group_scores["request"] == 15
        assert result.risk_score == 15
