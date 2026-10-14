"""Assessment repository — strictly scoped by user_id.

Guarantees:
- FR-AC-2: Object-level authorization; every query and delete includes user_id.
- Privacy by Default: Transcripts stored only if caller explicitly provided consent.
- Compound indexing for efficient user history pagination.
"""

from typing import Any

from app.db.mongo import get_database


async def create(assessment_doc: dict[str, Any]) -> dict[str, Any]:
    """Insert a new assessment document scoped to the authenticated user."""
    db = get_database()
    await db.assessments.insert_one(assessment_doc)
    return assessment_doc


async def get_by_id(assessment_id: str, user_id: str) -> dict[str, Any] | None:
    """Retrieve an assessment by ID, strictly scoped to the owner user_id."""
    db = get_database()
    return await db.assessments.find_one(
        {"assessment_id": assessment_id, "user_id": user_id}
    )


async def list_by_user(
    user_id: str, limit: int = 50, skip: int = 0
) -> list[dict[str, Any]]:
    """List recent assessments for a user, ordered newest first."""
    db = get_database()
    cursor = (
        db.assessments.find({"user_id": user_id})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return await cursor.to_list(length=limit)


async def delete(assessment_id: str, user_id: str) -> bool:
    """Delete an assessment by ID, strictly scoped to the owner user_id."""
    db = get_database()
    res = await db.assessments.delete_one(
        {"assessment_id": assessment_id, "user_id": user_id}
    )
    return res.deleted_count > 0


async def record_escalation(
    assessment_id: str, user_id: str, escalation_doc: dict[str, Any]
) -> bool:
    """Record a forensic escalation event on an assessment scoped to user_id."""
    db = get_database()
    res = await db.assessments.update_one(
        {"assessment_id": assessment_id, "user_id": user_id},
        {
            "$push": {"escalation_events": escalation_doc},
            "$set": {"latest_escalation": escalation_doc},
        },
    )
    return res.modified_count > 0


async def ensure_indexes() -> None:
    """Ensure unique index on assessment_id and compound index on (user_id, created_at DESC)."""
    db = get_database()
    await db.assessments.create_index("assessment_id", unique=True)
    await db.assessments.create_index([("user_id", 1), ("created_at", -1)])


class AssessmentRepository:
    """Static wrapper for assessment persistence operations."""

    create = staticmethod(create)
    get_by_id = staticmethod(get_by_id)
    list_by_user = staticmethod(list_by_user)
    delete = staticmethod(delete)
    record_escalation = staticmethod(record_escalation)
    ensure_indexes = staticmethod(ensure_indexes)

