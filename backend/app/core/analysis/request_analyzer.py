"""Request Analyzer: turns transcript text into structured signals.

Extracts money transfer, new destination, OTP request, password/PIN request,
confidential info, urgency, secrecy, and threatening language.
Handles local negations (e.g. 'I am NOT asking for your OTP').
Rule P8: Never silently invents values; marks uncertain extractions.
Framework-free, pure Python.
"""

from dataclasses import dataclass, field
from pathlib import Path
import re
from typing import Any
import yaml

from app.core.analysis.amount_parser import parse_amount

DEFAULT_PATTERNS_PATH = (
    Path(__file__).resolve().parents[3] / "config" / "patterns.yaml"
)


@dataclass
class ExtractedSignal:
    """Individual extracted signal with confidence and evidence span."""

    detected: bool = False
    confidence: float = 0.0
    evidence_span: str | None = None
    is_uncertain: bool = False
    provenance: str = "transcript_pattern"


@dataclass
class RequestAnalysisResult:
    """Complete structured output from analyzing an interaction transcript."""

    money_transfer: ExtractedSignal = field(default_factory=ExtractedSignal)
    amount_inr: float | None = None
    amount_is_uncertain: bool = False
    amount_span: str | None = None
    new_destination: ExtractedSignal = field(default_factory=ExtractedSignal)
    otp_request: ExtractedSignal = field(default_factory=ExtractedSignal)
    password_request: ExtractedSignal = field(default_factory=ExtractedSignal)
    confidential_info: ExtractedSignal = field(default_factory=ExtractedSignal)
    urgency: ExtractedSignal = field(default_factory=ExtractedSignal)
    secrecy: ExtractedSignal = field(default_factory=ExtractedSignal)
    threatening: ExtractedSignal = field(default_factory=ExtractedSignal)
    extraction_confidence: float = 1.0

    def to_dict(self) -> dict[str, Any]:
        """Convert analysis result to standard dictionary."""
        return {
            "money_transfer": self.money_transfer.detected,
            "amount_inr": self.amount_inr,
            "amount_is_uncertain": self.amount_is_uncertain,
            "amount_span": self.amount_span,
            "new_destination": self.new_destination.detected,
            "otp_request": self.otp_request.detected,
            "password_request": self.password_request.detected,
            "confidential_info": self.confidential_info.detected,
            "urgency_detected": self.urgency.detected,
            "secrecy_detected": self.secrecy.detected,
            "threatening_language_detected": self.threatening.detected,
            "extraction_confidence": self.extraction_confidence,
        }


def _check_negation(
    text: str,
    match_start: int,
    negation_words: set[str],
    max_window: int = 4,
) -> bool:
    """Check if any negation word appears in the window preceding match_start."""
    preceding_text = text[:match_start].strip()
    tokens = re.findall(r"\b[a-zA-Z']+\b", preceding_text)
    window = tokens[-max_window:] if tokens else []
    clean_window = [w.lower().replace("'", "") for w in window]
    return any(neg in clean_window for neg in negation_words)


def _match_pattern_category(
    text: str,
    category_config: dict[str, Any],
    negation_words: set[str],
    max_window: int = 4,
) -> ExtractedSignal:
    """Match regex patterns for a category, discarding negated instances."""
    patterns = category_config.get("patterns", [])
    default_conf = float(category_config.get("confidence", 0.90))

    for pat in patterns:
        try:
            regex = re.compile(pat, re.IGNORECASE)
        except re.error:
            continue

        for m in regex.finditer(text):
            if _check_negation(text, m.start(), negation_words, max_window):
                # Negated match (e.g. 'not asking for OTP') - skip
                continue

            return ExtractedSignal(
                detected=True,
                confidence=default_conf,
                evidence_span=m.group(0),
                is_uncertain=False,
            )

    return ExtractedSignal(detected=False, confidence=0.0)


class RequestAnalyzer:
    """Rule-based and pattern-driven analyzer for interaction transcripts."""

    def __init__(self, config_path: str | Path | None = None) -> None:
        target_path = Path(config_path) if config_path else DEFAULT_PATTERNS_PATH
        if target_path.exists():
            with open(target_path, "r", encoding="utf-8") as f:
                self.config = yaml.safe_load(f) or {}
        else:
            self.config = {}

        self.negation_words = set(
            self.config.get("negations", {}).get(
                "words",
                ["not", "dont", "never", "no", "nahi", "mat", "without"],
            )
        )
        self.negation_window = int(
            self.config.get("negations", {}).get("max_window_words", 4)
        )

    def analyze(self, transcript: str) -> RequestAnalysisResult:
        """Analyze a transcript and return structured signals with confidence."""
        if not transcript or not transcript.strip():
            return RequestAnalysisResult(extraction_confidence=0.0)

        req_pats = self.config.get("request_patterns", {})
        beh_pats = self.config.get("behavior_patterns", {})

        # 1. Parse amount
        parsed_amount = parse_amount(transcript)

        # 2. Extract request signals
        money_transfer = _match_pattern_category(
            transcript,
            req_pats.get("money_transfer", {}),
            self.negation_words,
            self.negation_window,
        )
        # If a concrete amount is detected, that also confirms money transfer
        if parsed_amount.value_inr is not None or parsed_amount.is_uncertain:
            money_transfer.detected = True
            money_transfer.confidence = max(
                money_transfer.confidence, parsed_amount.confidence
            )
            if not money_transfer.evidence_span:
                money_transfer.evidence_span = parsed_amount.raw_span

        new_destination = _match_pattern_category(
            transcript,
            req_pats.get("new_destination", {}),
            self.negation_words,
            self.negation_window,
        )

        otp_request = _match_pattern_category(
            transcript,
            req_pats.get("otp_request", {}),
            self.negation_words,
            self.negation_window,
        )

        password_request = _match_pattern_category(
            transcript,
            req_pats.get("password_pin_request", {}),
            self.negation_words,
            self.negation_window,
        )

        confidential_info = _match_pattern_category(
            transcript,
            req_pats.get("confidential_info", {}),
            self.negation_words,
            self.negation_window,
        )

        # 3. Extract behavioral language signals
        urgency = _match_pattern_category(
            transcript,
            beh_pats.get("urgency", {}),
            self.negation_words,
            self.negation_window,
        )

        secrecy = _match_pattern_category(
            transcript,
            beh_pats.get("secrecy", {}),
            self.negation_words,
            self.negation_window,
        )

        threatening = _match_pattern_category(
            transcript,
            beh_pats.get("threatening", {}),
            self.negation_words,
            self.negation_window,
        )

        # 4. Overall extraction confidence
        confidences = [
            s.confidence
            for s in [
                money_transfer,
                new_destination,
                otp_request,
                password_request,
                confidential_info,
                urgency,
                secrecy,
                threatening,
            ]
            if s.detected
        ]
        overall_conf = (
            sum(confidences) / len(confidences) if confidences else 1.0
        )
        if parsed_amount.is_uncertain:
            overall_conf = min(overall_conf, 0.70)

        return RequestAnalysisResult(
            money_transfer=money_transfer,
            amount_inr=parsed_amount.value_inr,
            amount_is_uncertain=parsed_amount.is_uncertain,
            amount_span=parsed_amount.raw_span,
            new_destination=new_destination,
            otp_request=otp_request,
            password_request=password_request,
            confidential_info=confidential_info,
            urgency=urgency,
            secrecy=secrecy,
            threatening=threatening,
            extraction_confidence=round(overall_conf, 2),
        )
