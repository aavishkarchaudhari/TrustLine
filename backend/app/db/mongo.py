"""MongoDB async client management.

Only this module (and repositories) should interact with the database driver.
"""

import logging

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

logger = logging.getLogger(__name__)

_client: AsyncIOMotorClient | None = None


async def connect_to_mongo(uri: str, timeout_ms: int = 5000) -> None:
    """Open a Motor client and verify connectivity with a ping."""
    global _client
    _client = AsyncIOMotorClient(uri, serverSelectionTimeoutMS=timeout_ms)
    try:
        await _client.admin.command("ping")
        logger.info("MongoDB ping succeeded")
    except Exception:
        if _client is not None:
            _client.close()
        _client = None
        raise


async def close_mongo_connection() -> None:
    """Close the Motor client if it is open."""
    global _client
    if _client is not None:
        _client.close()
        logger.info("MongoDB connection closed")
    _client = None


def get_database() -> AsyncIOMotorDatabase:
    """Return the default database derived from the connection URI.

    Raises ``RuntimeError`` if the client has not been initialised.
    """
    if _client is None:
        raise RuntimeError(
            "MongoDB client is not initialised. Call connect_to_mongo first."
        )
    return _client.get_default_database()
