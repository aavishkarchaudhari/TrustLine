"""Pydantic schemas for trusted contacts and identity checks."""

from datetime import datetime

from pydantic import BaseModel, Field


class ContactCreate(BaseModel):
    """Payload to create a new trusted contact."""

    display_name: str = Field(..., min_length=1, max_length=100)
    relationship: str = Field(..., min_length=1, max_length=100)
    verified_numbers: list[str] = Field(..., min_length=1)
    preferred_channels: list[str] = Field(default_factory=lambda: ["cellular_call"])
    notes: str | None = Field(default=None, max_length=500)


class ContactUpdate(BaseModel):
    """Payload for partial updates to an existing contact."""

    display_name: str | None = Field(default=None, min_length=1, max_length=100)
    relationship: str | None = Field(default=None, min_length=1, max_length=100)
    verified_numbers: list[str] | None = None
    preferred_channels: list[str] | None = None
    notes: str | None = Field(default=None, max_length=500)


class ContactResponse(BaseModel):
    """Public representation of a trusted contact."""

    contact_id: str
    user_id: str
    display_name: str
    relationship: str
    verified_numbers: list[str]
    preferred_channels: list[str]
    last_verified_at: datetime | None = None
    verification_method: str | None = None
    notes: str | None = None
    created_at: datetime
    updated_at: datetime


class IdentityCheckRequest(BaseModel):
    """Request payload to test identity signals against trusted contacts."""

    reported_number: str | None = None
    claimed_identity: str | None = None
    channel: str | None = None
    metadata_source: str = "user_entered"


class IdentitySignalsResponse(BaseModel):
    """Response containing individual identity and consistency signals."""

    number_matches_saved_contact: bool
    claimed_identity_matches_contact: bool
    number_matches_other_contact: bool
    channel_is_known: bool
    identity_independently_verified: bool
    metadata_source: str
    verification_age_days: int | None = None
    insufficient_data: bool
    matched_contact_id: str | None = None
    matched_contact_name: str | None = None
    notes: list[str] = Field(default_factory=list)


class ContactBatchCreate(BaseModel):
    """Payload to bulk-insert multiple contacts."""

    contacts: list[ContactCreate] = Field(..., min_length=1, max_length=1000)


class ContactBatchResponse(BaseModel):
    """Result summary of a bulk contact insertion."""

    inserted_count: int
    skipped_count: int
    errors: list[str] = Field(default_factory=list)

