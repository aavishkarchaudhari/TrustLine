"""Trusted contacts endpoints (Phase 2)."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user
from app.schemas.contact import (
    ContactBatchCreate,
    ContactBatchResponse,
    ContactCreate,
    ContactResponse,
    ContactUpdate,
    IdentityCheckRequest,
    IdentitySignalsResponse,
)
from app.services import contact_service
from app.services.contact_service import ContactValidationError

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.post("/batch", response_model=ContactBatchResponse, status_code=status.HTTP_201_CREATED)
async def batch_create_contacts_endpoint(
    payload: ContactBatchCreate,
    user: dict[str, Any] = Depends(get_current_user),
) -> ContactBatchResponse:
    """Bulk create trusted contacts for the current user."""
    result = await contact_service.create_contacts_batch(
        user_id=user["user_id"],
        contacts=payload.contacts,
    )
    return ContactBatchResponse(**result)


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def create_contact(
    payload: ContactCreate,
    user: dict[str, Any] = Depends(get_current_user),
) -> ContactResponse:
    """Add a new trusted contact for the current user."""
    try:
        contact = await contact_service.create_contact(
            user_id=user["user_id"],
            payload=payload,
        )
    except ContactValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    return ContactResponse(**contact)


@router.get("", response_model=list[ContactResponse])
async def list_contacts(
    user: dict[str, Any] = Depends(get_current_user),
) -> list[ContactResponse]:
    """Retrieve all trusted contacts for the current user."""
    contacts = await contact_service.list_contacts(user_id=user["user_id"])
    return [ContactResponse(**c) for c in contacts]


@router.get("/{contact_id}", response_model=ContactResponse)
async def get_contact(
    contact_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> ContactResponse:
    """Retrieve a single trusted contact by ID."""
    contact = await contact_service.get_contact(
        user_id=user["user_id"],
        contact_id=contact_id,
    )
    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact not found.",
        )
    return ContactResponse(**contact)


@router.patch("/{contact_id}", response_model=ContactResponse)
async def update_contact(
    contact_id: str,
    payload: ContactUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> ContactResponse:
    """Update contact information."""
    try:
        updated = await contact_service.update_contact(
            user_id=user["user_id"],
            contact_id=contact_id,
            payload=payload,
        )
    except ContactValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact not found.",
        )
    return ContactResponse(**updated)


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_contact(
    contact_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    """Delete a trusted contact."""
    deleted = await contact_service.delete_contact(
        user_id=user["user_id"],
        contact_id=contact_id,
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact not found.",
        )


@router.post("/check-identity", response_model=IdentitySignalsResponse)
async def check_identity_endpoint(
    payload: IdentityCheckRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> IdentitySignalsResponse:
    """Check identity and consistency signals against the user's contacts."""
    signals = await contact_service.evaluate_identity(
        user_id=user["user_id"],
        reported_number=payload.reported_number,
        claimed_identity=payload.claimed_identity,
        channel=payload.channel,
        metadata_source=payload.metadata_source,
    )
    return IdentitySignalsResponse(
        number_matches_saved_contact=signals.number_matches_saved_contact,
        claimed_identity_matches_contact=signals.claimed_identity_matches_contact,
        number_matches_other_contact=signals.number_matches_other_contact,
        channel_is_known=signals.channel_is_known,
        identity_independently_verified=signals.identity_independently_verified,
        metadata_source=signals.metadata_source,
        verification_age_days=signals.verification_age_days,
        insufficient_data=signals.insufficient_data,
        matched_contact_id=signals.matched_contact_id,
        matched_contact_name=signals.matched_contact_name,
        notes=signals.notes,
    )
