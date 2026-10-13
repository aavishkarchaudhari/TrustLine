"""API tests for authentication endpoints (Phase 1)."""

from datetime import datetime, timedelta, timezone

import jwt

from app.config import get_settings


def test_register_success(client):
    """Registering a new user returns 201 and public profile without password_hash."""
    payload = {
        "email": "test@example.com",
        "password": "SecurePassword123!",
        "display_name": "Test User",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201

    data = response.json()
    assert "user_id" in data
    assert data["email"] == "test@example.com"
    assert data["display_name"] == "Test User"
    assert "created_at" in data
    assert "password_hash" not in data
    assert "password" not in data


def test_register_duplicate_email(client):
    """Registering with an already used email returns 409 Conflict."""
    payload = {
        "email": "duplicate@example.com",
        "password": "SecurePassword123!",
        "display_name": "First User",
    }
    res1 = client.post("/api/auth/register", json=payload)
    assert res1.status_code == 201

    res2 = client.post("/api/auth/register", json=payload)
    assert res2.status_code == 409
    assert "already exists" in res2.json()["detail"].lower()


def test_register_validation(client):
    """Short passwords (<8 characters) or invalid payloads fail validation with 422."""
    payload = {
        "email": "short@example.com",
        "password": "short",
        "display_name": "User",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 422


def test_login_success(client):
    """Valid credentials return a JWT with bearer token_type."""
    reg_payload = {
        "email": "login@example.com",
        "password": "Password123!",
        "display_name": "Login User",
    }
    client.post("/api/auth/register", json=reg_payload)

    login_payload = {
        "email": "login@example.com",
        "password": "Password123!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 200

    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client):
    """Incorrect password returns 401 Unauthorized."""
    reg_payload = {
        "email": "wrongpwd@example.com",
        "password": "CorrectPassword123!",
        "display_name": "User",
    }
    client.post("/api/auth/register", json=reg_payload)

    login_payload = {
        "email": "wrongpwd@example.com",
        "password": "IncorrectPassword123!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert "invalid email or password" in response.json()["detail"].lower()


def test_login_nonexistent_user(client):
    """Unknown email returns 401 Unauthorized."""
    login_payload = {
        "email": "nonexistent@example.com",
        "password": "Password123!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401


def test_protected_route_unauthenticated(client):
    """Accessing /api/auth/me without an Authorization header returns 401."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_protected_route_authenticated(client):
    """Accessing /api/auth/me with a valid Bearer token returns 200 and user profile."""
    reg_payload = {
        "email": "me@example.com",
        "password": "Password123!",
        "display_name": "Profile User",
    }
    reg_res = client.post("/api/auth/register", json=reg_payload)
    user_id = reg_res.json()["user_id"]

    login_res = client.post(
        "/api/auth/login",
        json={"email": "me@example.com", "password": "Password123!"},
    )
    token = login_res.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200

    data = response.json()
    assert data["user_id"] == user_id
    assert data["email"] == "me@example.com"
    assert data["display_name"] == "Profile User"
    assert "password_hash" not in data


def test_protected_route_invalid_or_expired_token(client):
    """Malformed or expired tokens return 401."""
    # Malformed token
    headers = {"Authorization": "Bearer not-a-valid-jwt-token"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401

    # Expired token
    settings = get_settings()
    expired_payload = {
        "sub": "user_id_123",
        "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
    }
    expired_token = jwt.encode(
        expired_payload,
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )
    headers = {"Authorization": f"Bearer {expired_token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401
    assert "expired" in response.json()["detail"].lower()


def test_rate_limit_login(client):
    """Excessive login requests exceed the limit and return 429."""
    login_payload = {
        "email": "ratelimit@example.com",
        "password": "Password123!",
    }
    # login_limiter allows 10 requests per window
    for _ in range(10):
        client.post("/api/auth/login", json=login_payload)

    # The 11th request should be rate-limited
    res = client.post("/api/auth/login", json=login_payload)
    assert res.status_code == 429
    assert "too many requests" in res.json()["detail"].lower()
