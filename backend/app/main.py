"""FastAPI application factory for TrustLine."""

import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_assessments import router as assessments_router
from app.api.routes_auth import router as auth_router
from app.api.routes_contacts import router as contacts_router
from app.api.routes_health import router as health_router
from app.config import get_settings
from app.db.mongo import close_mongo_connection, connect_to_mongo
from app.db.repositories import assessments as assessments_repo
from app.db.repositories import contacts as contacts_repo
from app.db.repositories import users as user_repo

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Startup: connect to MongoDB.  Shutdown: disconnect."""
    settings = get_settings()
    try:
        await connect_to_mongo(settings.mongodb_uri)
        logger.info("Connected to MongoDB")
        try:
            await user_repo.ensure_indexes()
            await contacts_repo.ensure_indexes()
            await assessments_repo.ensure_indexes()
            logger.info("Database indexes ensured")
        except Exception as idx_exc:
            logger.warning("Could not ensure database indexes: %s", idx_exc)
    except Exception as exc:
        # The app still starts; health endpoint will report DB unavailable.
        logger.warning("Could not connect to MongoDB: %s", exc)
    yield
    await close_mongo_connection()
    logger.info("Disconnected from MongoDB")


def create_app() -> FastAPI:
    """Build and return the FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
    )

    # --- CORS -----------------------------------------------------------
    origins = [o.strip() for o in settings.cors_origins.split(",")]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # --- Routers --------------------------------------------------------
    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(contacts_router, prefix="/api")
    app.include_router(assessments_router, prefix="/api")

    return app

