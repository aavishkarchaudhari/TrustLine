# Audio adapters: ASR and spoof detection interfaces.

from app.core.audio.asr import (
    ASRProvider,
    FakeASR,
    OpenAIWhisperASR,
    TranscriptResult,
    TranscriptSegment,
    get_asr_provider,
)

__all__ = [
    "ASRProvider",
    "FakeASR",
    "OpenAIWhisperASR",
    "TranscriptResult",
    "TranscriptSegment",
    "get_asr_provider",
]
