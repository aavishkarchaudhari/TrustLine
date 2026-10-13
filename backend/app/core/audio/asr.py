"""Speech recognition (ASR) interfaces and test adapters.

Architecture 4.3 & Phase 5: Defines framework-free ASRProvider protocol
and FakeASR adapter to keep testing decoupled from heavy ML models.
Belongs to core/ — framework-free.
"""

from dataclasses import dataclass, field
from typing import Any, Protocol, runtime_checkable


@dataclass
class TranscriptSegment:
    """Individual segment or utterance from ASR transcription."""

    text: str
    start_sec: float = 0.0
    end_sec: float = 0.0
    confidence: float = 1.0


@dataclass
class TranscriptResult:
    """Structured transcription output from an ASR provider."""

    text: str
    avg_confidence: float = 1.0
    noisy_audio: bool = False
    segments: list[TranscriptSegment] = field(default_factory=list)


@runtime_checkable
class ASRProvider(Protocol):
    """Protocol interface for Speech-to-Text providers."""

    def transcribe(
        self, audio_data: bytes | str | Any, **kwargs: Any
    ) -> TranscriptResult:
        """Transcribe audio into structured text and confidence metadata."""
        ...


class FakeASR:
    """Canned test adapter implementing ASRProvider for unit and API tests."""

    def __init__(
        self,
        canned_text: str = "",
        avg_confidence: float = 0.95,
        noisy_audio: bool = False,
        segments: list[TranscriptSegment] | None = None,
    ) -> None:
        self.canned_text = canned_text
        self.avg_confidence = avg_confidence
        self.noisy_audio = noisy_audio
        self.segments = segments or []

    def transcribe(
        self, audio_data: bytes | str | Any, **kwargs: Any
    ) -> TranscriptResult:
        """Return the preconfigured canned transcript result."""
        text = (
            kwargs.get("text")
            or self.canned_text
            or (audio_data if isinstance(audio_data, str) else "")
        )
        return TranscriptResult(
            text=text,
            avg_confidence=self.avg_confidence,
            noisy_audio=self.noisy_audio,
            segments=list(self.segments),
        )
