"""Shared pytest fixtures for the TrustLine backend test suite."""

import pytest
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client():
    """Create a TestClient with MongoDB mocked out.

    The health endpoint will report database as 'unavailable' since
    no real connection is established.  This avoids requiring a running
    MongoDB instance for unit and API tests.
    """
    with patch("app.db.mongo.connect_to_mongo", new_callable=AsyncMock):
        with patch("app.db.mongo.close_mongo_connection", new_callable=AsyncMock):
            app = create_app()
            with TestClient(app) as tc:
                yield tc
