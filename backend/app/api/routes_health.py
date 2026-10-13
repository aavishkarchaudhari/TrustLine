"""Health-check endpoint — no authentication required."""

from fastapi import APIRouter

from app.db.mongo import get_database

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict:
    """Return service status and database connectivity."""
    db_status = "unavailable"
    try:
        db = get_database()
        await db.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "unavailable"

    return {
        "status": "ok",
        "service": "trustline",
        "database": db_status,
    }
