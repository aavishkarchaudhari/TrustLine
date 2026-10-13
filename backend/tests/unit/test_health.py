"""Tests for GET /api/health."""


def test_health_returns_ok(client):
    """Health endpoint responds 200 with expected fields."""
    response = client.get("/api/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "trustline"
    assert "database" in data


def test_health_database_field_is_string(client):
    """The database field is always a human-readable string."""
    response = client.get("/api/health")
    data = response.json()
    assert isinstance(data["database"], str)
    assert data["database"] in ("connected", "unavailable")
