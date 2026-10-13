"""Laya Content Risk Analysis Service.

Communicates with the second-stage ngrok-hosted Laya model API that evaluates
audio and spoken/transcript content for fraudulent language patterns and computes a
dynamic trust score separate from the acoustic voice-spoof pipeline.

Adheres to:
- Rule P3: Laya output is supplementary evidence, not a final verdict.
- Rule P10: No scoring logic lives here; only raw model output is extracted.
- Privacy by Default (Rule 10, FR-PV-2): Raw audio/transcript bytes are transient.
"""

import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

LAYA_DEFAULT_TIMEOUT = 300.0


@dataclass
class LayaAnalysisResult:
    """Standardised result returned by the Laya content risk service."""

    success: bool
    status: str  # success | not_configured | timeout | unreachable | server_error | error

    # Core model outputs
    dynamic_trust_score: float | None = None       # 0–100 raw model score
    risk_level: str | None = None                  # e.g. "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    red_flags_detected: list[str] = field(default_factory=list)
    explanation: str | None = None
    cross_channel_verification_required: bool = False
    recommended_actions: list[str] = field(default_factory=list)

    # Full raw payload (for storage / debugging)
    raw_response: dict[str, Any] | None = None
    error_message: str | None = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize for storage without exposing secrets."""
        data: dict[str, Any] = {
            "success": self.success,
            "status": self.status,
        }
        if self.dynamic_trust_score is not None:
            data["dynamic_trust_score"] = self.dynamic_trust_score
        if self.risk_level is not None:
            data["risk_level"] = self.risk_level
        if self.red_flags_detected:
            data["red_flags_detected"] = self.red_flags_detected
        if self.explanation:
            data["explanation"] = self.explanation
        data["cross_channel_verification_required"] = self.cross_channel_verification_required
        if self.recommended_actions:
            data["recommended_actions"] = self.recommended_actions
        if self.error_message:
            data["error_message"] = self.error_message
        return data


class LayaAnalysisService:
    """Async client for the Laya ngrok-hosted content risk analysis API."""

    def __init__(
        self,
        analyze_url: str | None = None,
        api_secret: str | None = None,
        timeout_seconds: float = LAYA_DEFAULT_TIMEOUT,
    ) -> None:
        self._analyze_url = analyze_url
        self._api_secret = api_secret
        self.timeout_seconds = timeout_seconds

    def _get_config(self) -> tuple[str | None, str | None]:
        settings = get_settings()
        analyze_url = self._analyze_url or settings.laya_analyze_url
        api_secret = self._api_secret or settings.laya_api_secret
        return analyze_url, api_secret

    async def analyze(
        self,
        transcript: str | None = None,
        audio_bytes: bytes | None = None,
        filename: str = "audio.wav",
    ) -> LayaAnalysisResult:
        """Send audio recording (or transcript) to the Laya API.

        The endpoint at /analyzelaya accepts multipart form data:
          - file: audio file (.wav, .mp3, etc.) - required by Laya audio model
          - Authentication: Authorization: Bearer <LAYA_API_SECRET>

        Returns a LayaAnalysisResult with the model's content risk assessment:
          - dynamic_trust_score: float (0-100)
          - risk_level: str
          - red_flags_detected: list[str]
          - explanation: str
          - cross_channel_verification_required: bool
          - recommended_actions: list[str]

        Never raises; all failures are encapsulated in result.success=False.
        """
        analyze_url, api_secret = self._get_config()
        if not analyze_url:
            return LayaAnalysisResult(
                success=False,
                status="not_configured",
                error_message="LAYA_ANALYZE_URL is not configured.",
            )

        headers = {
            "ngrok-skip-browser-warning": "true",
            "User-Agent": "TrustLine",
            "Accept": "application/json",
        }
        if api_secret and api_secret.strip():
            headers["Authorization"] = f"Bearer {api_secret.strip()}"

        settings = get_settings()
        req_timeout = getattr(settings, "laya_timeout_seconds", None) or self.timeout_seconds

        logger.info(
            "Sending Laya content analysis request to %s (has_audio=%s, filename=%s, timeout=%ss)",
            analyze_url,
            bool(audio_bytes),
            filename,
            req_timeout,
        )

        timeout_config = httpx.Timeout(
            timeout=req_timeout,
            connect=30.0,
            read=req_timeout,
            write=60.0,
            pool=30.0,
        )

        try:
            async with httpx.AsyncClient(timeout=timeout_config) as client:
                if audio_bytes:
                    ext = Path(filename).suffix.lower()
                    content_type = (
                        "audio/wav"
                        if ext == ".wav"
                        else "audio/mpeg"
                        if ext == ".mp3"
                        else "application/octet-stream"
                    )
                    files = {"file": (filename, audio_bytes, content_type)}
                    response = await client.post(
                        analyze_url,
                        headers=headers,
                        files=files,
                    )
                elif transcript and transcript.strip():
                    # Fallback if text-only assessment: send JSON
                    headers["Content-Type"] = "application/json"
                    response = await client.post(
                        analyze_url,
                        json={"conversation": transcript, "transcript": transcript},
                        headers=headers,
                    )
                else:
                    return LayaAnalysisResult(
                        success=False,
                        status="invalid_input",
                        error_message="Neither audio recording nor transcript provided for Laya analysis.",
                    )
        except httpx.TimeoutException:
            logger.warning("Laya API request timed out after %ss", req_timeout)
            return LayaAnalysisResult(
                success=False,
                status="timeout",
                error_message=f"Laya analysis timed out after {req_timeout}s.",
            )
        except (httpx.ConnectError, httpx.NetworkError) as exc:
            logger.warning("Laya API unreachable: %s", exc)
            return LayaAnalysisResult(
                success=False,
                status="unreachable",
                error_message="Laya analysis service is currently unreachable.",
            )
        except Exception as exc:
            logger.warning("Laya API request failed unexpectedly: %s", exc)
            return LayaAnalysisResult(
                success=False,
                status="error",
                error_message="Laya analysis encountered an unexpected connection error.",
            )

        logger.info("Laya API response: HTTP %d", response.status_code)

        if response.status_code in (401, 403):
            return LayaAnalysisResult(
                success=False,
                status="auth_failed",
                error_message="Laya API authentication failed (invalid LAYA_API_SECRET).",
            )

        if response.status_code == 422:
            detail_msg = "Laya rejected uploaded audio format or parameters."
            try:
                err_body = response.json()
                if isinstance(err_body, dict) and "detail" in err_body:
                    detail_str = str(err_body["detail"])
                    if "Whisper could not detect speech" in detail_str:
                        detail_msg = "Whisper could not detect intelligible speech in the audio recording."
                    else:
                        detail_msg = f"Laya payload rejected: {detail_str}"
            except Exception:
                pass
            return LayaAnalysisResult(
                success=False,
                status="invalid_payload",
                error_message=detail_msg,
            )

        if response.status_code >= 500:
            return LayaAnalysisResult(
                success=False,
                status="server_error",
                error_message=f"Laya server error (HTTP {response.status_code}).",
            )

        if response.status_code not in (200, 201):
            return LayaAnalysisResult(
                success=False,
                status="error",
                error_message=f"Laya API returned unexpected HTTP {response.status_code}.",
            )

        # Parse JSON
        try:
            data: dict[str, Any] = response.json()
        except Exception:
            return LayaAnalysisResult(
                success=False,
                status="invalid_response",
                error_message="Laya API returned malformed or non-JSON content.",
            )

        if not isinstance(data, dict):
            return LayaAnalysisResult(
                success=False,
                status="invalid_response",
                error_message="Laya API response must be a JSON object.",
            )

        # Extract known fields defensively
        dynamic_trust_score: float | None = None
        raw_score = data.get("dynamic_trust_score")
        if isinstance(raw_score, (int, float)):
            dynamic_trust_score = round(float(raw_score), 2)

        risk_level = str(data.get("risk_level") or "").upper() or None

        red_flags_raw = data.get("red_flags_detected") or []
        if not isinstance(red_flags_raw, list):
            red_flags_raw = [red_flags_raw]

        red_flags: list[str] = []
        for item in red_flags_raw:
            if isinstance(item, dict):
                factor = str(item.get("factor") or "").replace("_", " ").title()
                desc = str(item.get("description") or "").strip()
                if factor and desc:
                    red_flags.append(f"{factor}: {desc}")
                elif desc:
                    red_flags.append(desc)
                elif factor:
                    red_flags.append(factor)
            elif item:
                red_flags.append(str(item))

        explanation = str(data.get("explanation") or "").strip() or None

        cross_verify = bool(data.get("cross_channel_verification_required", False))

        rec_actions = data.get("recommended_actions") or []
        if not isinstance(rec_actions, list):
            rec_actions = [str(rec_actions)] if rec_actions else []
        rec_actions = [str(a) for a in rec_actions if a]

        return LayaAnalysisResult(
            success=True,
            status="success",
            dynamic_trust_score=dynamic_trust_score,
            risk_level=risk_level,
            red_flags_detected=red_flags,
            explanation=explanation,
            cross_channel_verification_required=cross_verify,
            recommended_actions=rec_actions,
            raw_response=data,
        )

    async def check_health(self) -> dict[str, Any]:
        """Probe the Laya health endpoint."""
        analyze_url, api_secret = self._get_config()
        if not analyze_url:
            return {"status": "not_configured", "reachable": False}

        base = analyze_url.replace("/analyzelaya", "")
        health_url = f"{base}/healthlaya"

        headers = {
            "ngrok-skip-browser-warning": "true",
            "User-Agent": "TrustLine",
        }
        if api_secret and api_secret.strip():
            headers["Authorization"] = f"Bearer {api_secret.strip()}"

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(health_url, headers=headers)
                if resp.status_code == 200:
                    try:
                        body: Any = resp.json()
                    except Exception:
                        body = "ok"
                    return {"status": "reachable", "reachable": True, "remote_response": body}
                return {"status": "unhealthy", "reachable": False, "http_status": resp.status_code}
        except Exception:
            return {"status": "unreachable", "reachable": False}


# Default singleton
laya_analysis_service = LayaAnalysisService()
