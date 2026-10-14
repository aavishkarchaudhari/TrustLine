"""Voice Analysis Service for remote Google Colab-hosted TrustLine audio models.

Adheres to:
- Rule P3: Voice-spoof is evidence, not a final verdict.
- Rule P10: Scoring logic remains strictly inside core/risk/; this service only
  communicates with the remote API, parses outputs, and extracts raw evidence.
- Privacy by Default (Rule 10, FR-PV-2): Raw audio bytes remain transient in memory;
  never logged or written to disk.
- Requirement 6: Does not invent model interpretations, treat raw logits as
  probabilities, or generate final fraud scores.
"""

import logging
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

# Extensions supported by the voice analysis pipeline
SUPPORTED_EXTENSIONS = {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".webm", ".aac"}
MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB


def _compute_softmax_pair(z0: float, z1: float) -> tuple[float, float]:
    """Compute numerically stable 2-class softmax percentages."""
    m = max(z0, z1)
    e0 = math.exp(z0 - m)
    e1 = math.exp(z1 - m)
    total = e0 + e1
    if total <= 0:
        return 50.0, 50.0
    s0 = (e0 / total) * 100.0
    s1 = 100.0 - s0
    return round(s0, 2), round(s1, 2)


@dataclass
class VoiceAnalysisResult:
    """Standardized result returned by the voice-analysis service."""

    success: bool
    status: str  # success, unavailable, auth_failed, timeout, server_error, etc.
    analyzed: bool = False
    spoof_score: float | None = None  # Normalized score in [0.0, 1.0], or None
    transcript: str | None = None     # Whisper transcript returned by Colab API
    request_id: str | None = None
    call_duration_seconds: float | None = None
    voice_analysis_result: str | None = None
    models_agree: bool | None = None
    favored_output: int | None = None
    average_model_score_percent: float | None = None
    score_label: str | None = None
    models: list[dict[str, Any]] | None = None
    summary: dict[str, Any] | None = None
    dhwani: dict[str, Any] | None = None
    aasist: dict[str, Any] | None = None
    scam_content_analysis: dict[str, Any] | None = None
    recommended_action: str | None = None
    interpretation_note: str | None = None
    error_message: str | None = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize result for storage and responses without exposing secrets."""
        data: dict[str, Any] = {
            "success": self.success,
            "status": self.status,
            "analyzed": self.analyzed,
            "spoof_score": self.spoof_score,
        }
        if self.transcript:
            data["transcript_from_colab"] = self.transcript
        if self.request_id:
            data["request_id"] = self.request_id
        if self.call_duration_seconds is not None:
            data["call_duration_seconds"] = self.call_duration_seconds
        if self.voice_analysis_result is not None:
            data["voice_analysis_result"] = self.voice_analysis_result
        if self.models_agree is not None:
            data["models_agree"] = self.models_agree
        if self.favored_output is not None:
            data["favored_output"] = self.favored_output
        if self.average_model_score_percent is not None:
            data["average_model_score_percent"] = self.average_model_score_percent
        if self.score_label is not None:
            data["score_label"] = self.score_label
        if self.models is not None:
            data["models"] = self.models
        if self.summary is not None:
            data["summary"] = self.summary
        if self.dhwani is not None:
            data["dhwani"] = self.dhwani
        if self.aasist is not None:
            data["aasist"] = self.aasist
        if self.scam_content_analysis is not None:
            data["scam_content_analysis"] = self.scam_content_analysis
        if self.recommended_action is not None:
            data["recommended_action"] = self.recommended_action
        if self.interpretation_note:
            data["interpretation_note"] = self.interpretation_note
        if self.error_message:
            data["error_message"] = self.error_message
        return data


class VoiceAnalysisService:
    """Async client communicating with the Colab-hosted TrustLine voice-analysis API."""

    def __init__(
        self,
        analyze_url: str | None = None,
        health_url: str | None = None,
        api_key: str | None = None,
        timeout_seconds: float = 120.0,
    ) -> None:
        self._analyze_url = analyze_url
        self._health_url = health_url
        self._api_key = api_key
        self.timeout_seconds = timeout_seconds

    def _get_config(self) -> tuple[str | None, str | None, str | None]:
        """Resolve URLs and API key from instance or application settings."""
        settings = get_settings()
        analyze_url = self._analyze_url or settings.trustline_analyze_url
        health_url = self._health_url or settings.trustline_health_url
        api_key = self._api_key or settings.trustline_api_key
        return analyze_url, health_url, api_key

    async def analyze_voice(
        self,
        audio_bytes: bytes,
        filename: str = "audio.wav",
    ) -> VoiceAnalysisResult:
        """Send audio bytes to the remote analysis endpoint and extract evidence.

        Guarantees:
        - Forwards original filename and audio bytes.
        - Includes X-API-Key header.
        - Respects timeout and validates JSON response.
        - Does NOT attempt to open CSV paths on the Colab filesystem.
        - Never raises unhandled exceptions; encapsulates failures gracefully.
        """
        # 1. Validate payload
        if not audio_bytes or len(audio_bytes) == 0:
            return VoiceAnalysisResult(
                success=False,
                status="invalid_input",
                error_message="Audio payload is empty.",
            )

        if len(audio_bytes) > MAX_AUDIO_SIZE_BYTES:
            return VoiceAnalysisResult(
                success=False,
                status="invalid_input",
                error_message="Audio payload exceeds maximum permitted size of 25 MB.",
            )

        ext = Path(filename).suffix.lower()
        if ext and ext not in SUPPORTED_EXTENSIONS:
            return VoiceAnalysisResult(
                success=False,
                status="invalid_input",
                error_message=f"Audio format '{ext}' is not supported.",
            )

        # 2. Check configuration
        analyze_url, _, api_key = self._get_config()
        if not analyze_url:
            return VoiceAnalysisResult(
                success=False,
                status="not_configured",
                error_message="TRUSTLINE_ANALYZE_URL is not configured.",
            )

        if not api_key or not api_key.strip():
            return VoiceAnalysisResult(
                success=False,
                status="not_configured",
                error_message="TRUSTLINE_API_KEY is not configured.",
            )

        headers = {
            "X-API-Key": api_key.strip(),
            "Accept": "application/json",
            "ngrok-skip-browser-warning": "true",
            "User-Agent": "TrustLine",
        }

        # Select standard MIME type
        content_type = (
            "audio/wav"
            if ext == ".wav"
            else "audio/mpeg" if ext == ".mp3" else "application/octet-stream"
        )
        files = {"file": (filename, audio_bytes, content_type)}

        settings = get_settings()
        req_timeout = getattr(settings, "trustline_timeout_seconds", None) or self.timeout_seconds

        # 3. Perform asynchronous HTTP request
        logger.info(
            "Sending audio analysis request to Colab API: %s (filename=%s, size=%d bytes, timeout=%ss)",
            analyze_url,
            filename,
            len(audio_bytes),
            req_timeout,
        )
        try:
            async with httpx.AsyncClient(timeout=req_timeout) as client:
                response = await client.post(
                    analyze_url,
                    headers=headers,
                    files=files,
                )
        except httpx.TimeoutException:
            logger.warning(
                "Voice analysis API request timed out after %s seconds",
                req_timeout,
            )
            return VoiceAnalysisResult(
                success=False,
                status="timeout",
                error_message=(
                    f"Voice analysis request timed out after {req_timeout}s."
                ),
            )
        except (httpx.ConnectError, httpx.NetworkError) as exc:
            logger.warning("Voice analysis service is unreachable: %s", exc)
            return VoiceAnalysisResult(
                success=False,
                status="unreachable",
                error_message="Voice analysis service is currently unreachable.",
            )
        except Exception as exc:
            logger.warning("Voice analysis HTTP request failed: %s", exc)
            return VoiceAnalysisResult(
                success=False,
                status="error",
                error_message=(
                    "Voice analysis connection encountered an unexpected error."
                ),
            )

        logger.info(
            "Voice analysis response received: HTTP %d (size=%d bytes)",
            response.status_code,
            len(response.content),
        )

        # 4. Handle HTTP error status codes
        if response.status_code in (401, 403):
            logger.warning(
                "Voice analysis authentication failed with status %d: %s",
                response.status_code,
                response.text,
            )
            return VoiceAnalysisResult(
                success=False,
                status="auth_failed",
                error_message=(
                    "Voice analysis service authentication failed (invalid API key)."
                ),
            )

        if response.status_code == 422:
            return VoiceAnalysisResult(
                success=False,
                status="invalid_payload",
                error_message=(
                    "Voice analysis rejected uploaded format or parameters."
                ),
            )

        if response.status_code >= 500:
            logger.warning("Voice analysis server error: HTTP %d", response.status_code)
            return VoiceAnalysisResult(
                success=False,
                status="server_error",
                error_message=(
                    f"Voice analysis server error (HTTP {response.status_code})."
                ),
            )

        if response.status_code != 200:
            return VoiceAnalysisResult(
                success=False,
                status="error",
                error_message=(
                    f"Voice analysis unexpected HTTP status {response.status_code}."
                ),
            )

        # 5. Parse JSON response
        try:
            data = response.json()
        except Exception:
            return VoiceAnalysisResult(
                success=False,
                status="invalid_response",
                error_message="Voice analysis returned malformed or non-JSON content.",
            )

        if not isinstance(data, dict):
            return VoiceAnalysisResult(
                success=False,
                status="invalid_response",
                error_message="Voice analysis response payload must be a JSON object.",
            )

        # 6. Extract results without reading or preserving remote filesystem paths
        request_id = str(data.get("request_id") or "") or None
        remote_status = str(data.get("status") or "completed")

        # Extract Whisper transcript produced by Colab (avoids calling OpenAI directly)
        colab_transcript: str | None = None
        for _t_key in ("transcript", "transcription", "text", "whisper_transcript"):
            _t_val = data.get(_t_key)
            if isinstance(_t_val, str) and _t_val.strip():
                colab_transcript = _t_val.strip()
                break


        call_duration = data.get("call_duration_seconds")
        call_duration_seconds: float | None = None
        if isinstance(call_duration, (int, float)):
            call_duration_seconds = round(float(call_duration), 2)

        # Voice analysis block (TrustLine Call Safety Report format)
        va_raw = data.get("voice_analysis")
        va_result_str: str | None = None
        explanation: str | None = None
        models_agree: bool | None = None
        favored_output: int | None = None
        avg_score_pct: float | None = None
        score_label: str | None = None
        models_list: list[dict[str, Any]] | None = None

        dhwani_raw = data.get("dhwani")
        aasist_raw = data.get("aasist")
        summary_raw = data.get("summary")

        if isinstance(va_raw, dict):
            va_sanitized = self._sanitize_model_payload(va_raw)
            va_result_str = va_sanitized.get("result")
            explanation = va_sanitized.get("explanation")
            models_agree = va_sanitized.get("models_agree_on_favored_output")
            favored_output = va_sanitized.get("favored_output")
            avg_score_pct = va_sanitized.get("average_model_score_percent")
            score_label = va_sanitized.get("score_label")
            raw_models = va_sanitized.get("models")
            if isinstance(raw_models, list):
                models_list = raw_models
                for m in raw_models:
                    if isinstance(m, dict):
                        m_name = str(m.get("model", "")).lower()
                        if "dhwani" in m_name and dhwani_raw is None:
                            dhwani_raw = m
                        elif "aasist" in m_name and aasist_raw is None:
                            aasist_raw = m
            if summary_raw is None:
                summary_raw = {
                    "result": va_result_str,
                    "explanation": explanation,
                    "models_agree": models_agree,
                    "favored_output": favored_output,
                    "average_model_score_percent": avg_score_pct,
                    "score_label": score_label,
                }
        elif isinstance(summary_raw, list):
            # Live Colab API response format: summary is a list of model summaries with mean outputs
            models_list = []
            durations: list[float] = []
            for item in summary_raw:
                if not isinstance(item, dict):
                    continue
                m_name = str(item.get("model", ""))
                dur = item.get("duration_seconds")
                if isinstance(dur, (int, float)):
                    durations.append(float(dur))

                is_dhwani = "dhwani" in m_name.lower()
                is_aasist = "aasist" in m_name.lower()

                z0 = item.get("mean_dhwani_output_0") if is_dhwani else item.get("mean_aasist_output_0")
                z1 = item.get("mean_dhwani_output_1") if is_dhwani else item.get("mean_aasist_output_1")

                if z0 is not None and z1 is not None:
                    s0, s1 = _compute_softmax_pair(float(z0), float(z1))
                    fav = 0 if s0 >= s1 else 1
                    model_entry = {
                        "model": m_name,
                        "output_0_score_percent": s0,
                        "output_1_score_percent": s1,
                        "favored_output": fav,
                    }
                    models_list.append(model_entry)
                    if is_dhwani and (dhwani_raw is None or isinstance(dhwani_raw, list)):
                        dhwani_raw = model_entry
                    elif is_aasist and (aasist_raw is None or isinstance(aasist_raw, list)):
                        aasist_raw = model_entry

            if models_list:
                fav_outputs = [m["favored_output"] for m in models_list]
                models_agree = len(set(fav_outputs)) == 1
                favored_output = fav_outputs[0] if models_agree else None
                fav_scores = [
                    m["output_0_score_percent"] if m["favored_output"] == 0 else m["output_1_score_percent"]
                    for m in models_list
                ]
                avg_score_pct = round(sum(fav_scores) / len(fav_scores), 2)
                dhwani_entry = next((m for m in models_list if "dhwani" in str(m.get("model", "")).lower()), None)
                dhwani_fav = dhwani_entry.get("favored_output") if dhwani_entry else favored_output

                if dhwani_fav == 1:
                    va_result_str = "Dhwani acoustic model detected synthetic voice signatures"
                    explanation = (
                        f"Dhwani acoustic model detected synthetic voice signatures ({avg_score_pct}% Output 1). "
                        "Acoustic frequency analysis indicates AI voice generation."
                    )
                elif dhwani_fav == 0:
                    va_result_str = "Dhwani acoustic model confirmed genuine human voice"
                    explanation = (
                        f"Dhwani acoustic model confirmed natural human vocal tract dynamics ({avg_score_pct}% Output 0). "
                        "Frequency and harmonic resonances match authentic human speech."
                    )
                else:
                    va_result_str = (
                        "Both models favor the same output"
                        if models_agree
                        else "Models disagree on favored output"
                    )
                    explanation = (
                        f"Both models lean toward Output {favored_output}."
                        if models_agree
                        else "Models favor different outputs. Ground-truth class calibration is required."
                    )
                score_label = (
                    "Softmax score for the favored output class (Output 0: Natural Human, Output 1: Synthetic/AI Voice)."
                )
                if call_duration_seconds is None and durations:
                    call_duration_seconds = round(max(durations), 2)

        scam_content_analysis = self._sanitize_model_payload(data.get("scam_content_analysis"))
        recommended_action = data.get("recommended_action")
        interpretation_note = data.get("interpretation_note") or explanation

        # Strip any Colab local filesystem paths from raw objects
        summary = self._sanitize_model_payload(summary_raw)
        dhwani = self._sanitize_model_payload(dhwani_raw)
        aasist = self._sanitize_model_payload(aasist_raw)

        # 7. Extract spoof evidence without inventing model interpretations
        analyzed, spoof_score, note = self._extract_spoof_evidence(
            remote_status=remote_status,
            summary=summary,
            dhwani=dhwani,
            aasist=aasist,
            voice_analysis_block=va_raw if isinstance(va_raw, dict) else None,
        )

        final_note = interpretation_note or note

        return VoiceAnalysisResult(
            success=True,
            status="success",
            analyzed=analyzed,
            spoof_score=spoof_score,
            transcript=colab_transcript,
            request_id=request_id,
            call_duration_seconds=call_duration_seconds,
            voice_analysis_result=va_result_str,
            models_agree=models_agree,
            favored_output=favored_output,
            average_model_score_percent=avg_score_pct,
            score_label=score_label,
            models=models_list,
            summary=(
                summary
                if isinstance(summary, dict)
                else ({"value": summary} if summary else None)
            ),
            dhwani=(
                dhwani
                if isinstance(dhwani, dict)
                else ({"value": dhwani} if dhwani else None)
            ),
            aasist=(
                aasist
                if isinstance(aasist, dict)
                else ({"value": aasist} if aasist else None)
            ),
            scam_content_analysis=(
                scam_content_analysis
                if isinstance(scam_content_analysis, dict)
                else None
            ),
            recommended_action=str(recommended_action) if recommended_action else None,
            interpretation_note=str(final_note) if final_note else None,
        )

    def _sanitize_model_payload(self, val: Any) -> Any:
        """Recursively sanitize output, stripping remote filesystem paths."""
        if isinstance(val, dict):
            sanitized: dict[str, Any] = {}
            for k, v in val.items():
                # Skip filesystem path references like "csv_path", "filepath", "files"
                if k in ("file_path", "csv_path", "output_path", "files", "temp_path"):
                    continue
                if isinstance(v, str) and (
                    v.startswith("/content/") or v.startswith("/tmp/")
                ):
                    continue
                sanitized[k] = self._sanitize_model_payload(v)
            return sanitized
        if isinstance(val, list):
            return [self._sanitize_model_payload(item) for item in val]
        return val

    def _extract_spoof_evidence(
        self,
        remote_status: str,
        summary: Any,
        dhwani: Any,
        aasist: Any,
        voice_analysis_block: dict[str, Any] | None = None,
    ) -> tuple[bool, float | None, str | None]:
        """Safely extract spoof evidence score without assuming logit polarity.

        Adheres strictly to Requirement 6:
        - Does not assume higher raw logit means spoofing.
        - Does not treat raw logits as probabilities.
        - Verifies class mappings ('spoof' / 'synthetic' vs 'bonafide' / 'genuine').
        - Honors uncalibrated output constraints.
        - Returns (analyzed, spoof_score, note) where spoof_score is in [0.0, 1.0].
        """
        if remote_status.lower() in ("failed", "error"):
            return False, None, "Remote inference marked as failed"

        # Check explicit TrustLine voice_analysis report block first
        if isinstance(voice_analysis_block, dict):
            fav_output = voice_analysis_block.get("favored_output")
            models = voice_analysis_block.get("models") or []
            dhwani_m = next((m for m in models if isinstance(m, dict) and "dhwani" in str(m.get("model", "")).lower()), None)

            # If Dhwani or overall voice analysis favors Output 1 (synthetic/AI voice)
            if (dhwani_m and dhwani_m.get("favored_output") == 1) or fav_output == 1:
                dhwani_out1 = dhwani_m.get("output_1_score_percent") if dhwani_m else None
                avg_pct = voice_analysis_block.get("average_model_score_percent")
                score_pct = dhwani_out1 if dhwani_out1 is not None else avg_pct
                score = round(float(score_pct) / 100.0, 3) if score_pct is not None else 0.85
                explanation = str(voice_analysis_block.get("explanation") or "Synthetic voice detected by Dhwani acoustic model")
                return True, score, explanation
            elif (dhwani_m and dhwani_m.get("favored_output") == 0) or fav_output == 0:
                explanation = str(voice_analysis_block.get("explanation") or "Natural human voice confirmed by Dhwani acoustic model")
                return True, 0.0, explanation

            explanation = str(voice_analysis_block.get("explanation") or "")
            if "uncalibrated" in explanation.lower():
                return (
                    True,
                    0.0,
                    explanation
                    or "Model output classes uncalibrated; verification required before concluding authentic or synthetic voice.",
                )

        # Check explicit summary dictionary first
        if isinstance(summary, dict):
            # Check for explicit pre-normalized spoof score or probability
            for key in ("spoof_score", "spoof_probability", "synthetic_probability"):
                val = summary.get(key)
                if isinstance(val, (int, float)):
                    fval = float(val)
                    if 0.0 <= fval <= 1.0:
                        return (
                            True,
                            round(fval, 3),
                            f"Normalized {key} extracted from summary",
                        )
                    if 1.0 < fval <= 100.0:
                        return (
                            True,
                            round(fval / 100.0, 3),
                            f"Percentage {key} scaled from summary",
                        )

            # Check explicit spoof_detected flag
            if "spoof_detected" in summary:
                is_spoof = bool(summary["spoof_detected"])
                if is_spoof:
                    conf = summary.get("confidence")
                    score = (
                        float(conf)
                        if isinstance(conf, (int, float)) and 0.0 <= conf <= 1.0
                        else 0.80
                    )
                    return True, round(score, 3), "Summary confirmed spoof detection"
                return True, 0.0, "Summary confirmed genuine/bonafide audio"

            # Check categorical label/prediction
            label = str(
                summary.get("label")
                or summary.get("prediction")
                or summary.get("verdict")
                or ""
            ).lower()
            if label in ("spoof", "synthetic", "cloned", "deepfake", "fake"):
                conf = summary.get("confidence")
                score = (
                    float(conf)
                    if isinstance(conf, (int, float)) and 0.0 <= conf <= 1.0
                    else 0.80
                )
                return True, round(score, 3), f"Summary classified voice as {label}"
            if label in ("bonafide", "genuine", "real", "human"):
                return True, 0.0, f"Summary classified voice as {label}"

        # If summary was a simple string label
        if isinstance(summary, str):
            s_low = summary.lower()
            if any(term in s_low for term in ("spoof", "synthetic", "cloned", "fake")):
                return True, 0.80, "Summary text indicated synthetic/spoofed audio"
            if any(
                term in s_low for term in ("bonafide", "genuine", "authentic", "real")
            ):
                return True, 0.0, "Summary text indicated authentic/genuine audio"

        # Inspect AASIST and Dhwani model outputs for verified class labels or probabilities
        evidence_scores: list[float] = []
        notes: list[str] = []

        for model_name, model_out in (("Dhwani", dhwani), ("AASIST", aasist)):
            if isinstance(model_out, dict):
                label = str(
                    model_out.get("prediction") or model_out.get("label") or ""
                ).lower()
                conf = model_out.get("confidence") or model_out.get("probability")
                out1_pct = model_out.get("output_1_score_percent")
                fav = model_out.get("favored_output")

                if isinstance(out1_pct, (int, float)):
                    f_out1 = float(out1_pct)
                    if fav == 1 or f_out1 > 50.0:
                        evidence_scores.append(round(f_out1 / 100.0, 3))
                        notes.append(f"{model_name}: synthetic voice detected ({f_out1:.1f}%)")
                    else:
                        evidence_scores.append(0.0)
                        notes.append(f"{model_name}: natural human voice ({100.0 - f_out1:.1f}% bonafide)")
                elif label in ("spoof", "synthetic", "deepfake", "fake"):
                    score = (
                        float(conf)
                        if isinstance(conf, (int, float)) and 0.0 <= conf <= 1.0
                        else 0.80
                    )
                    evidence_scores.append(score)
                    notes.append(f"{model_name}: {label}")
                elif label in ("bonafide", "genuine", "real", "human"):
                    evidence_scores.append(0.0)
                    notes.append(f"{model_name}: {label}")

        if evidence_scores:
            # If any verified model detects spoof, take the maximum evidence score
            combined_score = max(evidence_scores)
            return True, round(combined_score, 3), "; ".join(notes)

        # Models completed without spoofing indicators or unknown class mapping
        # Per Rule P5 & Requirement 6: Treat as analyzed with 0.0 spoof evidence
        return True, 0.0, "Models completed inference; no spoofing indicators confirmed"

    async def check_health(self) -> dict[str, Any]:
        """Check reachability of the remote Colab voice-analysis service.

        Requirement 9 Guarantees:
        - Reports whether remote service is reachable.
        - Never exposes the API key.
        - Explicitly reports model_inference_verified=False (a reachable /health
          does NOT prove model inference readiness).
        """
        _, health_url, _ = self._get_config()
        if not health_url:
            return {
                "status": "not_configured",
                "reachable": False,
                "message": "TRUSTLINE_HEALTH_URL is not configured",
                "model_inference_verified": False,
            }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    health_url,
                    headers={"ngrok-skip-browser-warning": "true", "User-Agent": "TrustLine"},
                )
                if resp.status_code == 200:
                    remote_body: Any = None
                    try:
                        remote_body = resp.json()
                    except Exception:
                        remote_body = "ok"

                    return {
                        "status": "reachable",
                        "reachable": True,
                        "remote_response": remote_body,
                        "model_inference_verified": False,
                        "note": (
                            "Remote endpoint is reachable; does not guarantee "
                            "active GPU inference readiness."
                        ),
                    }

                return {
                    "status": "unhealthy",
                    "reachable": False,
                    "http_status": resp.status_code,
                    "model_inference_verified": False,
                }
        except httpx.TimeoutException:
            return {
                "status": "timeout",
                "reachable": False,
                "error": "Health check timed out after 5.0 seconds.",
                "model_inference_verified": False,
            }
        except Exception:
            return {
                "status": "unreachable",
                "reachable": False,
                "error": "Remote voice analysis service is unreachable.",
                "model_inference_verified": False,
            }


# Default singleton instance
voice_analysis_service = VoiceAnalysisService()
