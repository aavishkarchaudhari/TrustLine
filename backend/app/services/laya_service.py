"""Laya Content Risk Analysis Service.

Communicates with the second-stage ngrok-hosted Laya model API that evaluates
spoken/transcript content for fraudulent language patterns and computes a
dynamic trust score separate from the acoustic voice-spoof pipeline.

Adheres to:
- Rule P3: Laya output is supplementary evidence, not a final verdict.
- Rule P10: No scoring logic lives here; only raw model output is extracted.
- Privacy by Default (Rule 10, FR-PV-2): Raw transcript bytes are transient.
"""

import logging
from dataclasses import dataclass, field
from typing import Any

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

LAYA_DEFAULT_TIMEOUT = 60.0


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
        timeout_seconds: float = LAYA_DEFAULT_TIMEOUT,
    ) -> None:
        self._analyze_url = analyze_url
        self.timeout_seconds = timeout_seconds

    def _get_analyze_url(self) -> str | None:
        settings = get_settings()
        return self._analyze_url or settings.laya_analyze_url

    async def analyze(
        self,
        transcript: str,
        audio_bytes: bytes | None = None,
        filename: str = "audio.wav",
    ) -> LayaAnalysisResult:
        """Send transcript (and optionally audio) to the Laya API.

        The endpoint at /analyzelaya accepts multipart form data:
          - transcript (text field, required)
          - file (audio file, optional)

        Returns a LayaAnalysisResult with the model's content risk assessment.
        Never raises; all failures are encapsulated in result.success=False.
        """
        analyze_url = self._get_analyze_url()
        if not analyze_url:
            return LayaAnalysisResult(
                success=False,
                status="not_configured",
                error_message="LAYA_ANALYZE_URL is not configured.",
            )

        if not transcript or not transcript.strip():
            return LayaAnalysisResult(
                success=False,
                status="invalid_input",
                error_message="Transcript is empty; Laya analysis requires spoken content.",
            )

        # Build multipart form
        form_data: dict[str, Any] = {"transcript": transcript}
        files: dict[str, Any] | None = None
        if audio_bytes:
            files = {"file": (filename, audio_bytes, "application/octet-stream")}

        headers = {
            "ngrok-skip-browser-warning": "true",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        logger.info(
            "Sending Laya content analysis request to %s (conversation_len=%d)",
            analyze_url,
            len(transcript),
        )

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    analyze_url,
                    json={"conversation": transcript},
                    headers=headers,
                )
        except httpx.TimeoutException:
            logger.warning("Laya API request timed out after %ss", self.timeout_seconds)
            return LayaAnalysisResult(
                success=False,
                status="timeout",
                error_message=f"Laya analysis timed out after {self.timeout_seconds}s.",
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
        analyze_url = self._get_analyze_url()
        if not analyze_url:
            return {"status": "not_configured", "reachable": False}

        # Derive health URL from base
        base = analyze_url.replace("/analyzelaya", "")
        health_url = f"{base}/healthlaya"

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    health_url,
                    headers={"ngrok-skip-browser-warning": "true"},
                )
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
