"""API tests for trusted contacts endpoints (Phase 2)."""


def _get_auth_headers(client, email="contacts_user@example.com"):
    client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "Password123!",
            "display_name": "Contacts User",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": "Password123!"},
    )
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_contact_success(client):
    """Creating a contact normalizes numbers and returns 201."""
    headers = _get_auth_headers(client, email="user_create@example.com")
    payload = {
        "display_name": "Rohan Sharma",
        "relationship": "Brother",
        "verified_numbers": ["9876543210"],  # will be normalized to +919876543210
        "preferred_channels": ["cellular_call", "whatsapp"],
        "notes": "Emergency contact",
    }
    response = client.post("/api/contacts", json=payload, headers=headers)
    assert response.status_code == 201

    data = response.json()
    assert "contact_id" in data
    assert data["display_name"] == "Rohan Sharma"
    assert data["relationship"] == "Brother"
    assert data["verified_numbers"] == ["+919876543210"]
    assert "whatsapp" in data["preferred_channels"]


def test_create_contact_invalid_number_returns_400(client):
    """Invalid phone number returns 400 Bad Request."""
    headers = _get_auth_headers(client, email="user_invalid@example.com")
    payload = {
        "display_name": "Invalid Person",
        "relationship": "Friend",
        "verified_numbers": ["123"],
    }
    response = client.post("/api/contacts", json=payload, headers=headers)
    assert response.status_code == 400


def test_list_contacts(client):
    """GET /api/contacts returns all contacts for the authenticated user."""
    headers = _get_auth_headers(client, email="user_list@example.com")
    client.post(
        "/api/contacts",
        json={
            "display_name": "Auntie",
            "relationship": "Aunt",
            "verified_numbers": ["9876543211"],
        },
        headers=headers,
    )
    client.post(
        "/api/contacts",
        json={
            "display_name": "Uncle",
            "relationship": "Uncle",
            "verified_numbers": ["9876543212"],
        },
        headers=headers,
    )

    response = client.get("/api/contacts", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2


def test_get_and_update_contact(client):
    """Retrieve and patch a contact."""
    headers = _get_auth_headers(client, email="user_update@example.com")
    create_res = client.post(
        "/api/contacts",
        json={
            "display_name": "Sister",
            "relationship": "Sister",
            "verified_numbers": ["9876543213"],
        },
        headers=headers,
    )
    contact_id = create_res.json()["contact_id"]

    # Get single
    get_res = client.get(f"/api/contacts/{contact_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["display_name"] == "Sister"

    # Patch
    patch_res = client.patch(
        f"/api/contacts/{contact_id}",
        json={"notes": "Updated note", "preferred_channels": ["telegram"]},
        headers=headers,
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["notes"] == "Updated note"
    assert patch_res.json()["preferred_channels"] == ["telegram"]


def test_delete_contact(client):
    """DELETE /api/contacts/{contact_id} removes contact."""
    headers = _get_auth_headers(client, email="user_del@example.com")
    create_res = client.post(
        "/api/contacts",
        json={
            "display_name": "Temporary",
            "relationship": "Colleague",
            "verified_numbers": ["9876543214"],
        },
        headers=headers,
    )
    contact_id = create_res.json()["contact_id"]

    del_res = client.delete(f"/api/contacts/{contact_id}", headers=headers)
    assert del_res.status_code == 204

    # Subsequent get should be 404
    get_res = client.get(f"/api/contacts/{contact_id}", headers=headers)
    assert get_res.status_code == 404


def test_check_identity_endpoint(client):
    """POST /api/contacts/check-identity runs consistency check."""
    headers = _get_auth_headers(client, email="user_ident@example.com")
    client.post(
        "/api/contacts",
        json={
            "display_name": "Father",
            "relationship": "Father",
            "verified_numbers": ["9876543210"],
        },
        headers=headers,
    )

    check_payload = {
        "reported_number": "09876543210",
        "claimed_identity": "Father",
        "channel": "cellular_call",
    }
    response = client.post(
        "/api/contacts/check-identity", json=check_payload, headers=headers
    )
    assert response.status_code == 200

    data = response.json()
    assert data["number_matches_saved_contact"] is True
    assert data["claimed_identity_matches_contact"] is True
    assert data["identity_independently_verified"] is False


def test_batch_create_contacts_success(client):
    """Batch creating contacts persists valid entries and returns summary counts."""
    headers = _get_auth_headers(client, email="user_batch@example.com")
    payload = {
        "contacts": [
            {
                "display_name": "Alice Smith",
                "relationship": "Colleague",
                "verified_numbers": ["9876543210"],
            },
            {
                "display_name": "Bob Jones",
                "relationship": "Friend",
                "verified_numbers": ["9123456789"],
            },
            {
                "display_name": "Invalid Person",
                "relationship": "Unknown",
                "verified_numbers": ["000"],
            },
        ]
    }
    response = client.post("/api/contacts/batch", json=payload, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["inserted_count"] == 2
    assert data["skipped_count"] == 1
    assert len(data["errors"]) == 1

    # Verify contacts in list
    list_res = client.get("/api/contacts", headers=headers)
    assert len(list_res.json()) == 2

