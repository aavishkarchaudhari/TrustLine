# Audio adapters: ASR and spoof detection interfaces.

from app.core.audio.asr import (
    ASRProvider,
    FakeASR,
    TranscriptResult,
    TranscriptSegment,
)

__all__ = [
    "ASRProvider",
    "FakeASR",
    "TranscriptResult",
    "TranscriptSegment",
]
