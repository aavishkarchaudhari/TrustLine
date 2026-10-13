"""Risk Engine core module.

Framework-free risk scoring, group caps, safety overrides,
and verification recommendations.
"""

from app.core.risk.engine import RiskEngine, assess
from app.core.risk.models import (
    AssessmentResult,
    Contribution,
    RiskLevel,
    SafetyOverride,
    Signals,
)
from app.core.risk.recommendations import build_recommendations
from app.core.risk.rules import RiskConfig, evaluate_rules, load_risk_config

__all__ = [
    "AssessmentResult",
    "Contribution",
    "RiskConfig",
    "RiskEngine",
    "RiskLevel",
    "SafetyOverride",
    "Signals",
    "assess",
    "build_recommendations",
    "evaluate_rules",
    "load_risk_config",
]
