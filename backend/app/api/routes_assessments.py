"""Assessment endpoints (Phase 5).

Guarantees:
- Rule P10 & FR-RE-5: All scoring logic remains strictly inside core/risk/.
- Privacy by Default (Rule 10 & FR-PV-3): Transcripts stored only with explicit consent.
- Object-Level Authorization (FR-AC-2): All lookups and deletions strictly scoped to current_user.
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_current_user
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentListItemResponse,
    AssessmentResponse,
)
from app.services.assessment_service import AssessmentService

router = APIRouter(prefix="/assessments", tags=["Assessments"])
assessment_service = AssessmentService()


@router.post("", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
async def create_assessment(
    payload: AssessmentCreateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> AssessmentResponse:
    """Create a new fraud risk assessment for an interaction transcript."""
    return await assessment_service.create_assessment(
        user_id=current_user["user_id"],
        request_data=payload,
    )


@router.get("", response_model=list[AssessmentListItemResponse], status_code=status.HTTP_200_OK)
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


@router.get("/{assessment_id}", response_model=AssessmentResponse, status_code=status.HTTP_200_OK)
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
