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
            if all(doc.get(k) == v for k, v in query.items()):
                return dict(doc)
        return None

    async def create_index(self, key, unique=False):
        return None


class MockContactsCollection:
    """In-memory collection mock for contacts repository operations."""

    def __init__(self):
        self.docs = []

    async def insert_one(self, doc):
        self.docs.append(dict(doc))
        return None

    async def find_one(self, query):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return dict(doc)
        return None

    def find(self, query):
        filtered = [
            dict(d) for d in self.docs if all(d.get(k) == v for k, v in query.items())
        ]

        class MockCursor:
            def __init__(self, items):
                self.items = items

            def sort(self, key, direction=1):
                self.items.sort(key=lambda x: str(x.get(key, "")))
                return self

            async def to_list(self, length=1000):
                return self.items[:length]

        return MockCursor(filtered)

    async def find_one_and_update(self, query, update, return_document=True):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                if "$set" in update:
                    doc.update(update["$set"])
                return dict(doc)
        return None

    async def delete_one(self, query):
        class DeleteResult:
            def __init__(self, count):
                self.deleted_count = count

        for i, doc in enumerate(self.docs):
            if all(doc.get(k) == v for k, v in query.items()):
                self.docs.pop(i)
                return DeleteResult(1)
        return DeleteResult(0)

    async def create_index(self, key, unique=False):
        return None


class MockAssessmentsCollection:
    """In-memory collection mock for assessment repository operations."""

    def __init__(self):
        self.docs = []

    async def insert_one(self, doc):
        self.docs.append(dict(doc))
        return None

    async def find_one(self, query):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return dict(doc)
        return None

    def find(self, query):
        filtered = [
            dict(d) for d in self.docs if all(d.get(k) == v for k, v in query.items())
        ]

        class MockCursor:
            def __init__(self, items):
                self.items = items

            def sort(self, key, direction=1):
                if direction == -1:
                    self.items.sort(key=lambda x: str(x.get(key, "")), reverse=True)
                else:
                    self.items.sort(key=lambda x: str(x.get(key, "")))
                return self

            def skip(self, n):
                self.items = self.items[n:]
                return self

            def limit(self, n):
                self.items = self.items[:n]
                return self

            async def to_list(self, length=1000):
                return self.items[:length]

        return MockCursor(filtered)

    async def delete_one(self, query):
        class DeleteResult:
            def __init__(self, count):
                self.deleted_count = count

        for i, doc in enumerate(self.docs):
            if all(doc.get(k) == v for k, v in query.items()):
                self.docs.pop(i)
                return DeleteResult(1)
        return DeleteResult(0)

    async def update_one(self, query, update):
        class UpdateResult:
            def __init__(self, count):
                self.modified_count = count

        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                if "$set" in update:
                    doc.update(update["$set"])
                if "$push" in update:
                    for k, val in update["$push"].items():
                        if k not in doc or not isinstance(doc[k], list):
                            doc[k] = []
                        doc[k].append(val)
                return UpdateResult(1)
        return UpdateResult(0)

    async def create_index(self, key, unique=False):
        return None


class MockDatabase:
    """Mock MongoDB database providing in-memory collections."""

    def __init__(self):
        self.users = MockUsersCollection()
        self.contacts = MockContactsCollection()
        self.assessments = MockAssessmentsCollection()


@pytest.fixture
def mock_db():
    """Provide an in-memory MongoDB mock database."""
    db = MockDatabase()
    with (
        patch("app.db.repositories.users.get_database", return_value=db),
        patch("app.db.repositories.contacts.get_database", return_value=db),
        patch("app.db.repositories.assessments.get_database", return_value=db),
        patch("app.db.mongo.get_database", return_value=db),
    ):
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
