"""Health-check endpoint — no authentication required."""

from fastapi import APIRouter

from app.db.mongo import get_database
from app.services.voice_analysis_service import voice_analysis_service

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict:
    """Return service status, database connectivity, and voice-service reachability."""
    db_status = "unavailable"
    try:
        db = get_database()
        await db.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "unavailable"

    voice_health = await voice_analysis_service.check_health()

    return {
        "status": "ok",
        "service": "trustline",
        "database": db_status,
        "voice_service": voice_health.get("status", "unavailable"),
    }


@router.get("/health/voice")
async def voice_health_check() -> dict:
    """Check reachability of remote Colab voice service without leaking secrets."""
    return await voice_analysis_service.check_health()
