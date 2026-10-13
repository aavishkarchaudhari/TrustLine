"""Shared pytest fixtures for the TrustLine backend test suite."""

from unittest.mock import AsyncMock, patch

import pytest


class MockUsersCollection:
    """In-memory collection mock for user repository operations."""

    def __init__(self):
        self.docs = []

    async def insert_one(self, doc):
        self.docs.append(dict(doc))
        return None

    async def find_one(self, query):
        for doc in self.docs:
            match = True
            for k, v in query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                return dict(doc)
        return None

    async def create_index(self, key, unique=False):
        return None


class MockDatabase:
    """Mock MongoDB database providing in-memory collections."""

    def __init__(self):
        self.users = MockUsersCollection()


@pytest.fixture
def mock_db():
    """Provide an in-memory MongoDB mock database."""
    db = MockDatabase()
    with patch("app.db.repositories.users.get_database", return_value=db), \
         patch("app.db.mongo.get_database", return_value=db):
        yield db


@pytest.fixture
def client(mock_db):
    """Create a TestClient with MongoDB mocked out.

    The health endpoint will report database as 'unavailable' since
    no real connection is established. This avoids requiring a running
    MongoDB instance for unit and API tests.
    """
    from fastapi.testclient import TestClient

    from app.main import create_app
    from app.utils.rate_limit import login_limiter, register_limiter

    login_limiter._hits.clear()
    register_limiter._hits.clear()

    with patch("app.db.mongo.connect_to_mongo", new_callable=AsyncMock):
        with patch("app.db.mongo.close_mongo_connection", new_callable=AsyncMock):
            app = create_app()
            with TestClient(app) as tc:
                yield tc
