"""Speech recognition (ASR) interfaces, test adapters, and OpenAI Whisper provider.

Architecture 4.3: Defines framework-free ASRProvider protocol, FakeASR adapter,
and OpenAIWhisperASR for production speech-to-text transcription.
Belongs to core/ — framework-free.
"""

from dataclasses import dataclass, field
import io
import math
from typing import Any, Protocol, runtime_checkable

import httpx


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


class OpenAIWhisperASR:
    """ASR provider using OpenAI's hosted whisper-1 model."""

    def __init__(
        self,
        api_key: str | None = None,
        model: str = "whisper-1",
        timeout_seconds: float = 60.0,
    ) -> None:
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds

    def transcribe(
        self, audio_data: bytes | str | Any, **kwargs: Any
    ) -> TranscriptResult:
        """Transcribe audio content via OpenAI Whisper API."""
        if not self.api_key or not self.api_key.strip():
            raise ValueError(
                "OpenAI API key is missing. Please set OPENAI_API_KEY in your .env file."
            )

        filename = kwargs.get("filename") or "recording.mp3"

        # Read audio bytes if path was provided
        if isinstance(audio_data, str):
            with open(audio_data, "rb") as f:
                content = f.read()
        elif isinstance(audio_data, (bytes, bytearray)):
            content = bytes(audio_data)
        elif hasattr(audio_data, "read"):
            content = audio_data.read()
        else:
            raise ValueError("Unsupported audio data format; expected bytes, buffer, or file path.")

        headers = {"Authorization": f"Bearer {self.api_key.strip()}"}
        files = {"file": (filename, content)}
        data = {"model": self.model, "response_format": "verbose_json"}

        with httpx.Client(timeout=self.timeout_seconds) as client:
            resp = client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers=headers,
                files=files,
                data=data,
            )

            if resp.status_code != 200:
                raise RuntimeError(
                    f"OpenAI Whisper API error (status {resp.status_code}): {resp.text}"
                )

            res_json = resp.json()
            full_text = res_json.get("text", "").strip()

            segments: list[TranscriptSegment] = []
            logprobs: list[float] = []

            for seg in res_json.get("segments", []):
                seg_text = seg.get("text", "").strip()
                start_sec = float(seg.get("start", 0.0))
                end_sec = float(seg.get("end", 0.0))
                # OpenAI returns avg_logprob, convert to confidence in [0, 1]
                avg_logprob = seg.get("avg_logprob")
                conf = 0.90
                if avg_logprob is not None:
                    # exp(logprob) gives probability estimate
                    conf = max(0.1, min(0.99, math.exp(float(avg_logprob))))
                    logprobs.append(conf)

                segments.append(
                    TranscriptSegment(
                        text=seg_text,
                        start_sec=start_sec,
                        end_sec=end_sec,
                        confidence=round(conf, 2),
                    )
                )

            avg_conf = (
                sum(logprobs) / len(logprobs)
                if logprobs
                else 0.95
            )

            return TranscriptResult(
                text=full_text,
                avg_confidence=round(avg_conf, 2),
                noisy_audio=False,
                segments=segments,
            )


def get_asr_provider(
    api_key: str | None = None,
    force_fake: bool = False,
    canned_text: str = "",
) -> ASRProvider:
    """Factory returning configured ASR provider (OpenAI Whisper or FakeASR)."""
    if not force_fake and api_key and api_key.strip():
        return OpenAIWhisperASR(api_key=api_key.strip())
    return FakeASR(canned_text=canned_text)
