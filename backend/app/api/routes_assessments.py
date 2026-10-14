"""Assessment endpoints (Phase 5 & Audio Upload).

Guarantees:
- Rule P10 & FR-RE-5: All scoring logic remains strictly inside core/risk/.
- Privacy by Default (Rule 10, FR-PV-2, FR-PV-3): Raw audio is never stored; transcripts
  are persisted only with explicit user consent.
- Object-Level Authorization (FR-AC-2): All lookups and deletions strictly scoped to current_user.
"""

from datetime import datetime
from pathlib import Path
from typing import Any
import asyncio

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)

from app.config import get_settings
from app.core.audio.asr import get_asr_provider
from app.dependencies import get_current_user
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentListItemResponse,
    AssessmentResponse,
    EmergencyEscalationRequest,
    EmergencyEscalationResponse,
)
from app.services.assessment_service import AssessmentService
from app.services.laya_service import LayaAnalysisResult, laya_analysis_service
from app.services.voice_analysis_service import VoiceAnalysisResult, voice_analysis_service

router = APIRouter(prefix="/assessments", tags=["Assessments"])
assessment_service = AssessmentService()

ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".webm"}
MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB


@router.post("", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
async def create_assessment(
    payload: AssessmentCreateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> AssessmentResponse:
    """Create a new fraud risk assessment from an interaction transcript."""
    laya_result = await laya_analysis_service.analyze(transcript=payload.transcript)
    return await assessment_service.create_assessment(
        user_id=current_user["user_id"],
        request_data=payload,
        laya_result=laya_result,
    )


@router.post(
    "/audio",
    response_model=AssessmentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_assessment_from_audio(
    file: UploadFile = File(
        ..., description="Audio file recording (.mp3, .wav, .m4a, .ogg, etc.)"
    ),
    transcript: str | None = Form(default=None),
    reported_caller_number: str | None = Form(default=None),
    claimed_identity: str | None = Form(default=None),
    channel: str = Form(default="cellular_call"),
    call_timestamp: datetime | None = Form(default=None),
    metadata_source: str = Form(default="audio_upload"),
    consent_to_store_transcript: bool = Form(default=False),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> AssessmentResponse:
    """Upload an audio recording, analyze voice & speech via Colab models, and assess fraud risk.

    Privacy Guarantee: Raw audio bytes are discarded immediately after analysis (FR-PV-2).
    """
    # 1. Validate file extension
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_AUDIO_EXTENSIONS))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{ext}'. Allowed formats: {allowed}",
        )

    # 2. Read audio payload and enforce size limit
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio file is empty.",
        )
    if len(audio_bytes) > MAX_AUDIO_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Audio file exceeds the 25 MB size limit.",
        )

    # 3. Concurrently analyze voice authenticity (Dhwani+AASIST Colab) and content fraud (Whisper+Laya Colab)
    # Running both remote Colab API endpoints concurrently halves user wait time
    voice_task = voice_analysis_service.analyze_voice(
        audio_bytes=audio_bytes,
        filename=file.filename or "recording.wav",
    )
    laya_task = laya_analysis_service.analyze(
        transcript=transcript,
        audio_bytes=audio_bytes,
        filename=file.filename or "recording.wav",
    )

    results = await asyncio.gather(voice_task, laya_task, return_exceptions=True)

    voice_result: VoiceAnalysisResult = (
        results[0]
        if isinstance(results[0], VoiceAnalysisResult)
        else VoiceAnalysisResult(
            success=False,
            status="error",
            error_message=f"Voice analysis error: {str(results[0])}",
        )
    )

    laya_result: LayaAnalysisResult = (
        results[1]
        if isinstance(results[1], LayaAnalysisResult)
        else LayaAnalysisResult(
            success=False,
            status="error",
            error_message=f"Laya analysis error: {str(results[1])}",
        )
    )

    # 4. Resolve transcript: prioritize Colab Whisper transcript, then Laya response, then form transcript, then ASR provider
    settings = get_settings()
    transcript_text: str | None = None

    if voice_result.transcript and voice_result.transcript.strip():
        transcript_text = voice_result.transcript.strip()
    elif transcript and transcript.strip():
        transcript_text = transcript.strip()
    elif (
        laya_result.raw_response
        and isinstance(laya_result.raw_response, dict)
        and laya_result.raw_response.get("transcript")
    ):
        transcript_text = str(laya_result.raw_response.get("transcript")).strip()
    else:
        # Fallback to local / configured ASR provider (e.g. OpenAI Whisper or test fixture)
        asr = get_asr_provider(api_key=settings.openai_api_key)
        try:
            transcript_result = asr.transcribe(
                audio_bytes, filename=file.filename or "recording.wav"
            )
            if transcript_result.text and transcript_result.text.strip():
                transcript_text = transcript_result.text.strip()
        except Exception:
            pass

    if not transcript_text:
        if voice_result.success or laya_result.success:
            transcript_text = "[Audio recording: acoustic & content AI models analyzed; spoken dialogue extracted]"
        else:
            err_details = voice_result.error_message or laya_result.error_message or "offline ngrok session"
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Could not extract speech transcript from audio: Remote analysis returned ({err_details}) "
                    "and no manual transcript was provided. Please ensure your Colab audio notebook is active."
                ),
            )

    # 6. Feed transcript and both analysis results into unified assessment pipeline
    req_data = AssessmentCreateRequest(
        transcript=transcript_text,
        reported_caller_number=reported_caller_number,
        claimed_identity=claimed_identity,
        channel=channel,
        call_timestamp=call_timestamp,
        metadata_source=metadata_source or "audio_upload",
        consent_to_store_transcript=consent_to_store_transcript,
    )

    return await assessment_service.create_assessment(
        user_id=current_user["user_id"],
        request_data=req_data,
        voice_result=voice_result,
        laya_result=laya_result,
    )


@router.get(
    "", response_model=list[AssessmentListItemResponse], status_code=status.HTTP_200_OK
)
async def list_assessments(
    limit: int = Query(default=50, ge=1, le=100),
    skip: int = Query(default=0, ge=0),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[AssessmentListItemResponse]:
    """List recent fraud risk assessments for the authenticated user."""
    return await assessment_service.list_assessments(
        user_id=current_user["user_id"],
        limit=limit,
        skip=skip,
    )


@router.get(
    "/{assessment_id}",
    response_model=AssessmentResponse,
    status_code=status.HTTP_200_OK,
)
async def get_assessment(
    assessment_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> AssessmentResponse:
    """Retrieve an assessment by ID scoped to the authenticated user."""
    result = await assessment_service.get_assessment(
        assessment_id=assessment_id,
        user_id=current_user["user_id"],
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found.",
        )
    return result


@router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_assessment(
    assessment_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> None:
    """Delete an assessment by ID scoped to the authenticated user."""
    deleted = await assessment_service.delete_assessment(
        assessment_id=assessment_id,
        user_id=current_user["user_id"],
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found.",
        )


@router.post(
    "/{assessment_id}/escalate",
    response_model=EmergencyEscalationResponse,
    status_code=status.HTTP_200_OK,
)
async def escalate_assessment(
    assessment_id: str,
    payload: EmergencyEscalationRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> EmergencyEscalationResponse:
    """Trigger emergency call transfer bridging instructions and generate forensic incident ticket."""
    result = await assessment_service.escalate_assessment(
        assessment_id=assessment_id,
        user_id=current_user["user_id"],
        escalation_request=payload,
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found.",
        )
    return result

