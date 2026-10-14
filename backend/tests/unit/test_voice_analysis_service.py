"""Unit tests for VoiceAnalysisService with mocked HTTP responses.

Ensures:
- No paid or live external API usage during test runs.
- Graceful error handling for timeouts, auth failures, 5xx errors, unreachable service.
- Verification that raw logits are not treated as probabilities and CSV paths are stripped.
- Health check verification without API key leakage and with model_inference_verified=False.
"""

from unittest.mock import AsyncMock, patch

import httpx
import pytest

from app.services.voice_analysis_service import (
    VoiceAnalysisService,
)


@pytest.fixture
def mock_service():
    """Create a service instance with explicit dummy credentials."""
    return VoiceAnalysisService(
        analyze_url="https://test.ngrok-free.dev/analyze",
        health_url="https://test.ngrok-free.dev/health",
        api_key="test-secret-key-12345",
        timeout_seconds=5.0,
    )


@pytest.mark.asyncio
async def test_analyze_voice_success_spoof_detected(mock_service):
    """Voice analysis successfully extracts spoof evidence and strips remote CSV paths."""
    mock_response = httpx.Response(
        status_code=200,
        json={
            "request_id": "req-abc-123",
            "status": "success",
            "summary": {
                "spoof_score": 0.88,
                "spoof_detected": True,
                "label": "spoof",
                "csv_path": "/content/drive/MyDrive/models/analysis_req-abc-123.csv",
            },
            "dhwani": {
                "prediction": "spoof",
                "confidence": 0.85,
                "file_path": "/content/dhwani_tmp.wav",
            },
            "aasist": {
                "prediction": "spoof",
                "confidence": 0.91,
                "output_path": "/content/aasist_out.csv",
            },
            "files": {
                "features": "/content/features.csv",
            },
            "interpretation_note": "Acoustic synthesis artifacts identified in upper spectral band",
        },
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        dummy_audio = b"RIFF....WAVEfmt ...."
        result = await mock_service.analyze_voice(dummy_audio, filename="sample.wav")

        assert result.success is True
        assert result.status == "success"
        assert result.analyzed is True
        assert result.spoof_score == 0.88
        assert result.request_id == "req-abc-123"
        assert "Acoustic synthesis artifacts" in (result.interpretation_note or "")

        # Verify filesystem paths were stripped and not preserved
        summary = result.summary or {}
        assert "csv_path" not in summary
        dhwani = result.dhwani or {}
        assert "file_path" not in dhwani
        aasist = result.aasist or {}
        assert "output_path" not in aasist


@pytest.mark.asyncio
async def test_analyze_voice_success_genuine_bonafide(mock_service):
    """Voice analysis confirms genuine/bonafide audio with 0.0 spoof evidence score."""
    mock_response = httpx.Response(
        status_code=200,
        json={
            "request_id": "req-gen-777",
            "status": "success",
            "summary": {
                "spoof_detected": False,
                "label": "bonafide",
            },
            "dhwani": {"prediction": "bonafide", "confidence": 0.99},
            "aasist": {"prediction": "bonafide", "confidence": 0.98},
            "interpretation_note": "Natural vocal tract resonances confirmed",
        },
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        dummy_audio = b"RIFF....WAVEfmt ...."
        result = await mock_service.analyze_voice(dummy_audio, filename="natural.wav")

        assert result.success is True
        assert result.status == "success"
        assert result.analyzed is True
        assert result.spoof_score == 0.0
        assert result.request_id == "req-gen-777"


@pytest.mark.asyncio
async def test_analyze_voice_auth_failure_401(mock_service):
    """HTTP 401 returns auth_failed without crashing or logging secrets."""
    mock_response = httpx.Response(
        status_code=401,
        json={"detail": "Invalid API key"},
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        result = await mock_service.analyze_voice(
            b"fake audio bytes", filename="audio.wav"
        )

        assert result.success is False
        assert result.status == "auth_failed"
        assert result.analyzed is False
        assert result.spoof_score is None
        assert "invalid api key" in (result.error_message or "").lower()


@pytest.mark.asyncio
async def test_analyze_voice_timeout(mock_service):
    """HTTP timeout returns timeout status gracefully."""
    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.side_effect = httpx.TimeoutException("Connection timed out")

        result = await mock_service.analyze_voice(
            b"fake audio bytes", filename="audio.wav"
        )

        assert result.success is False
        assert result.status == "timeout"
        assert result.analyzed is False
        assert result.spoof_score is None
        assert "timed out" in (result.error_message or "").lower()


@pytest.mark.asyncio
async def test_analyze_voice_unreachable(mock_service):
    """Connection or DNS failure returns unreachable status."""
    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.side_effect = httpx.ConnectError(
            "Could not resolve ngrok tunnel host"
        )

        result = await mock_service.analyze_voice(
            b"fake audio bytes", filename="audio.wav"
        )

        assert result.success is False
        assert result.status == "unreachable"
        assert result.analyzed is False
        assert result.spoof_score is None
        assert "unreachable" in (result.error_message or "").lower()


@pytest.mark.asyncio
async def test_analyze_voice_server_error_500(mock_service):
    """Colab 500 error returns server_error status."""
    mock_response = httpx.Response(
        status_code=500,
        text="Internal Server Error: CUDA out of memory",
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        result = await mock_service.analyze_voice(
            b"fake audio bytes", filename="audio.wav"
        )

        assert result.success is False
        assert result.status == "server_error"
        assert result.analyzed is False
        assert "500" in (result.error_message or "")


@pytest.mark.asyncio
async def test_analyze_voice_invalid_json(mock_service):
    """Non-JSON response (e.g. ngrok HTML error) returns invalid_response status."""
    mock_response = httpx.Response(
        status_code=200,
        text="<html><body>ngrok tunnel offline</body></html>",
        headers={"content-type": "text/html"},
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        result = await mock_service.analyze_voice(
            b"fake audio bytes", filename="audio.wav"
        )

        assert result.success is False
        assert result.status == "invalid_response"
        assert result.analyzed is False


@pytest.mark.asyncio
async def test_analyze_voice_unconfigured():
    """Unconfigured service returns not_configured without performing network requests."""
    unconfigured_service = VoiceAnalysisService(
        analyze_url=None,
        health_url=None,
        api_key=None,
    )

    with patch("app.services.voice_analysis_service.get_settings") as mock_settings:
        mock_settings.return_value.trustline_analyze_url = None
        mock_settings.return_value.trustline_api_key = None

        result = await unconfigured_service.analyze_voice(b"fake audio bytes")
        assert result.success is False
        assert result.status == "not_configured"


@pytest.mark.asyncio
async def test_analyze_voice_empty_payload(mock_service):
    """Empty audio bytes rejected immediately."""
    result = await mock_service.analyze_voice(b"")
    assert result.success is False
    assert result.status == "invalid_input"
    assert "empty" in (result.error_message or "").lower()


@pytest.mark.asyncio
async def test_check_health_reachable(mock_service):
    """Health check reports reachable without exposing API key and confirms model_inference_verified=False."""
    mock_response = httpx.Response(
        status_code=200,
        json={"status": "ok", "service": "trustline-voice-analysis"},
        headers={"content-type": "application/json"},
        request=httpx.Request("GET", "https://test.ngrok-free.dev/health"),
    )

    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_response

        health = await mock_service.check_health()

        assert health["status"] == "reachable"
        assert health["reachable"] is True
        assert health["model_inference_verified"] is False
        # Ensure secret key is never present in health response
        assert "api_key" not in health
        assert "secret" not in str(health)


@pytest.mark.asyncio
async def test_check_health_unreachable_and_timeout(mock_service):
    """Health check handles timeouts and network failures safely."""
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_get.side_effect = httpx.TimeoutException("Timed out")

        health = await mock_service.check_health()
        assert health["status"] == "timeout"
        assert health["reachable"] is False
        assert health["model_inference_verified"] is False

    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_get.side_effect = httpx.ConnectError("Connection refused")

        health = await mock_service.check_health()
        assert health["status"] == "unreachable"
        assert health["reachable"] is False
        assert health["model_inference_verified"] is False


@pytest.mark.asyncio
async def test_analyze_voice_call_safety_report_format(mock_service):
    """Test voice analysis accurately parses the exact TrustLine Call Safety Report from Colab."""
    colab_report = {
        "title": "TrustLine Call Safety Report",
        "request_id": "65dfd28fb0b94f5daaea79ce20798850",
        "call_duration_seconds": 36.84,
        "voice_analysis": {
            "result": "Both models favor the same output",
            "explanation": "Both models lean toward Output 0. The meaning of this output must be verified before calling the voice genuine or AI-generated.",
            "models_agree_on_favored_output": True,
            "favored_output": 0,
            "average_model_score_percent": 99.98,
            "score_label": "Average softmax score for the favored output; not a calibrated confidence or fraud probability.",
            "models": [
                {
                    "model": "Dhwani",
                    "output_0_score_percent": 99.99,
                    "output_1_score_percent": 0.01,
                    "favored_output": 0,
                },
                {
                    "model": "AASIST",
                    "output_0_score_percent": 99.97,
                    "output_1_score_percent": 0.03,
                    "favored_output": 0,
                },
            ],
        },
        "scam_content_analysis": {
            "status": "Not analyzed",
            "message": "The spoken content has not yet been checked for scam indicators.",
        },
        "recommended_action": "Verify the caller independently before transferring money or sharing OTPs, passwords, or sensitive information.",
    }

    mock_response = httpx.Response(
        status_code=200,
        json=colab_report,
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        result = await mock_service.analyze_voice(b"dummy-audio-bytes-wav", filename="call.wav")

        assert result.success is True
        assert result.status == "success"
        assert result.analyzed is True
        # Output 0 is uncalibrated, so spoof_score must be 0.0 (Rule P5 / Requirement 6)
        assert result.spoof_score == 0.0
        assert result.call_duration_seconds == 36.84
        assert result.request_id == "65dfd28fb0b94f5daaea79ce20798850"
        assert result.models_agree is True
        assert result.favored_output == 0
        assert result.average_model_score_percent == 99.98
        assert "Dhwani" in [m["model"] for m in result.models]
        assert "AASIST" in [m["model"] for m in result.models]
        assert result.dhwani["output_0_score_percent"] == 99.99
        assert result.aasist["output_0_score_percent"] == 99.97
        assert "meaning of this output must be verified" in result.interpretation_note

        # Verify serialization
        d = result.to_dict()
        assert d["call_duration_seconds"] == 36.84
        assert d["favored_output"] == 0
        assert d["models_agree"] is True
        assert d["dhwani"]["output_0_score_percent"] == 99.99


@pytest.mark.asyncio
async def test_analyze_voice_ai_voice_detected_output_1(mock_service):
    """When Dhwani acoustic model favors Output 1, spoof score reflects high AI likelihood."""
    colab_report = {
        "title": "TrustLine Call Safety Report",
        "request_id": "ai-voice-test-8899",
        "call_duration_seconds": 18.2,
        "voice_analysis": {
            "result": "Dhwani acoustic model detected synthetic voice signatures",
            "explanation": "Dhwani acoustic model detected synthetic voice signatures (96.8% Output 1).",
            "models_agree_on_favored_output": True,
            "favored_output": 1,
            "average_model_score_percent": 96.8,
            "score_label": "Softmax score for Output 1: Synthetic/AI Voice",
            "models": [
                {
                    "model": "Dhwani",
                    "output_0_score_percent": 3.2,
                    "output_1_score_percent": 96.8,
                    "favored_output": 1,
                },
                {
                    "model": "AASIST",
                    "output_0_score_percent": 5.1,
                    "output_1_score_percent": 94.9,
                    "favored_output": 1,
                },
            ],
        },
        "scam_content_analysis": {
            "status": "Not analyzed",
            "message": "The spoken content has not yet been checked for scam indicators.",
        },
        "recommended_action": "Do not trust caller identity. Verify through known secondary channels.",
    }

    mock_response = httpx.Response(
        status_code=200,
        json=colab_report,
        request=httpx.Request("POST", "https://test.ngrok-free.dev/analyze"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        result = await mock_service.analyze_voice(b"fake-ai-audio-bytes-wav", filename="ai_call.wav")

        assert result.success is True
        assert result.status == "success"
        assert result.analyzed is True
        # Output 1 is synthetic/spoof: spoof_score is >= 0.90
        assert result.spoof_score == 0.968
        assert result.favored_output == 1
        assert result.dhwani["output_1_score_percent"] == 96.8
        assert result.dhwani["favored_output"] == 1
        assert "synthetic voice" in result.interpretation_note.lower()


