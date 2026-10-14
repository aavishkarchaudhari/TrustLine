"""Pydantic schemas for voice/transcript fraud risk assessment.

Enforces:
- Rule P1: Fields contain risk_score (0-100), never fraud probability.
- Rule 10 & FR-PV-3: Raw transcripts exposed only when consent is True.
- Rule FR-AC-2: Output scoped to authenticated user.
"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class AssessmentCreateRequest(BaseModel):
    """Payload to request an explainable fraud risk assessment."""

    transcript: str = Field(
        ..., min_length=1, description="Transcript text of interaction"
    )
    reported_caller_number: str | None = Field(
        default=None,
        description="Reported phone number of caller (e.g. +919876543210)",
    )
    claimed_identity: str | None = Field(
        default=None,
        description="Claimed relationship or name (e.g. Son, Rohan, Bank Executive)",
    )
    channel: str = Field(
        default="cellular_call",
        description="Communication channel (cellular_call, whatsapp_call, telegram, etc.)",
    )
    call_timestamp: datetime | None = Field(
        default=None,
        description="Timestamp when interaction occurred (UTC or ISO-8601)",
    )
    metadata_source: str = Field(
        default="user_entered",
        description="Provenance of metadata (user_entered, device_api, provider)",
    )
    consent_to_store_transcript: bool = Field(
        default=False,
        description="Explicit user consent to persist transcript text (Rule 10, FR-PV-3)",
    )


class ContributionSchema(BaseModel):
    """Individual rule contribution to the overall risk score."""

    rule_id: str
    group: str
    points: int
    reason_code: str
    reason_text: str


class ReasonSchema(BaseModel):
    """Client-facing reason item mirroring contributions for frontend compatibility."""

    code: str
    points: int
    text: str


class SafetyOverrideSchema(BaseModel):
    """Safety override triggered by critical requests (e.g. OTP, PIN)."""

    rule_id: str
    reason_code: str
    reason_text: str
    mandatory_warning: bool = True


class AssessmentResponse(BaseModel):
    """Complete, explainable fraud-risk assessment response."""

    assessment_id: str
    user_id: str
    created_at: datetime
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: str
    contributions: list[ContributionSchema] = Field(default_factory=list)
    reasons: list[ReasonSchema] = Field(default_factory=list)
    group_scores: dict[str, int] = Field(default_factory=dict)
    uncapped_group_scores: dict[str, int] = Field(default_factory=dict)
    missing_data: list[str] = Field(default_factory=list)
    safety_overrides: list[SafetyOverrideSchema] = Field(default_factory=list)
    mandatory_warning: bool = False
    recommended_action: str
    verification_steps: list[str] = Field(default_factory=list)
    limitations_notice: str
    limitations: str = ""
    reported_caller_number: str | None = None
    claimed_identity: str | None = None
    channel: str = "cellular_call"
    call_timestamp: datetime | None = None
    metadata_source: str = "user_entered"
    consent_to_store_transcript: bool = False
    transcript: str | None = Field(
        default=None,
        description="Returned only if consent was True; otherwise None",
    )
    voice_analysis: dict[str, Any] | None = Field(
        default=None,
        description="Preserved raw model outputs and provenance from voice API",
    )
    laya_analysis: dict[str, Any] | None = Field(
        default=None,
        description="Second-stage Laya content/text risk model outputs",
    )


class AssessmentListItemResponse(BaseModel):
    """Summarized assessment item for list views."""

    assessment_id: str
    user_id: str
    created_at: datetime
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: str
    mandatory_warning: bool = False
    reported_caller_number: str | None = None
    claimed_identity: str | None = None
    channel: str = "cellular_call"
    recommended_action: str


class EmergencyEscalationRequest(BaseModel):
    """Payload to trigger an emergency transfer or forensic escalation."""

    department: str = Field(
        default="national_cyber_crime_helpline_1930",
        description="Target department (national_cyber_crime_helpline_1930, local_police_cyber_cell, forensic_lab)",
    )
    transfer_method: str = Field(
        default="conference_bridge",
        description="Transfer mechanism (conference_bridge, direct_dispatch, sos_alert)",
    )
    caller_phone_number: str | None = None
    notes: str | None = None


class EmergencyEscalationResponse(BaseModel):
    """Tamper-evident forensic incident ticket and call transfer instructions."""

    ticket_id: str
    assessment_id: str
    department_name: str
    dial_number: str
    conference_instructions: str
    status: str = "dispatched"
    escalated_at: datetime
    evidence_summary: dict[str, Any]

