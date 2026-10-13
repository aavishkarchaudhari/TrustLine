"""Shared pytest fixtures for the TrustLine backend test suite."""

from unittest.mock import AsyncMock, patch

import pytest


@pytest.fixture
def client():
    """Create a TestClient with MongoDB mocked out.

    The health endpoint will report database as 'unavailable' since
    no real connection is established.  This avoids requiring a running
    MongoDB instance for unit and API tests.

    Imports are inside the fixture so that pure-stdlib tests (like the
    import-lint test) can run without installing backend dependencies.
    """
    from fastapi.testclient import TestClient

    from app.main import create_app

    with patch("app.db.mongo.connect_to_mongo", new_callable=AsyncMock):
        with patch("app.db.mongo.close_mongo_connection", new_callable=AsyncMock):
            app = create_app()
            with TestClient(app) as tc:
                yield tc

