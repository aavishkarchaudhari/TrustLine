"""Analysis package: request and behavior analyzers.

Framework-free modules for parsing amounts, matching transcript patterns,
and detecting contextual anomalies.
"""

from app.core.analysis.amount_parser import ParsedAmount, parse_amount
from app.core.analysis.behavior_analyzer import (
    BehaviorAnalysisResult,
    BehaviorAnalyzer,
)
from app.core.analysis.request_analyzer import (
    ExtractedSignal,
    RequestAnalysisResult,
    RequestAnalyzer,
)

__all__ = [
    "BehaviorAnalysisResult",
    "BehaviorAnalyzer",
    "ExtractedSignal",
    "ParsedAmount",
    "RequestAnalysisResult",
    "RequestAnalyzer",
    "parse_amount",
]
