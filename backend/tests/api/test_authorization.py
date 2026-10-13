"""Authorization tests: user isolation enforcement.

Verifies that User A cannot read, modify, or delete User B's contacts (Rule 8.1).
"""


def _get_token(client, email):
    client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "Password123!",
            "display_name": email.split("@")[0],
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": "Password123!"},
    )
    return login_res.json()["access_token"]


def test_user_cannot_access_another_users_contacts(client):
    """User B cannot view, edit, or delete contacts owned by User A."""
    token_a = _get_token(client, "user_alice@example.com")
    token_b = _get_token(client, "user_bob@example.com")

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A creates a contact
    create_res = client.post(
        "/api/contacts",
        json={
            "display_name": "Alice Secret Contact",
            "relationship": "Confidential",
            "verified_numbers": ["9876543299"],
        },
        headers=headers_a,
    )
    assert create_res.status_code == 201
    contact_id = create_res.json()["contact_id"]

    # User B lists contacts — must not see Alice's contact
    list_res_b = client.get("/api/contacts", headers=headers_b)
    assert list_res_b.status_code == 200
    b_contacts = list_res_b.json()
    assert all(c["contact_id"] != contact_id for c in b_contacts)

    # User B attempts to GET Alice's contact — returns 404 (do not reveal existence)
    get_res_b = client.get(f"/api/contacts/{contact_id}", headers=headers_b)
    assert get_res_b.status_code == 404

    # User B attempts to PATCH Alice's contact — returns 404
    patch_res_b = client.patch(
        f"/api/contacts/{contact_id}",
        json={"display_name": "Hacked Name"},
        headers=headers_b,
    )
    assert patch_res_b.status_code == 404

    # User B attempts to DELETE Alice's contact — returns 404
    del_res_b = client.delete(f"/api/contacts/{contact_id}", headers=headers_b)
    assert del_res_b.status_code == 404

    # Alice verifies her contact is still intact
    get_res_a = client.get(f"/api/contacts/{contact_id}", headers=headers_a)
    assert get_res_a.status_code == 200
    assert get_res_a.json()["display_name"] == "Alice Secret Contact"


def test_user_cannot_access_another_users_assessments(client):
    """User B cannot view or delete assessments owned by User A (FR-AC-2)."""
    token_a = _get_token(client, "alice_assess@example.com")
    token_b = _get_token(client, "bob_assess@example.com")

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A creates an assessment
    create_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Hello, this is an assessment test for Alice.",
            "reported_caller_number": "+919876543210",
            "claimed_identity": "Alice Friend",
            "consent_to_store_transcript": True,
        },
        headers=headers_a,
    )
    assert create_res.status_code == 201
    assessment_id = create_res.json()["assessment_id"]

    # User B lists assessments — must not see Alice's assessment
    list_res_b = client.get("/api/assessments", headers=headers_b)
    assert list_res_b.status_code == 200
    b_items = list_res_b.json()
    assert all(item["assessment_id"] != assessment_id for item in b_items)

    # User B attempts to GET Alice's assessment — returns 404
    get_res_b = client.get(f"/api/assessments/{assessment_id}", headers=headers_b)
    assert get_res_b.status_code == 404

    # User B attempts to DELETE Alice's assessment — returns 404
    del_res_b = client.delete(f"/api/assessments/{assessment_id}", headers=headers_b)
    assert del_res_b.status_code == 404

    # Alice verifies her assessment is still accessible
    get_res_a = client.get(f"/api/assessments/{assessment_id}", headers=headers_a)
    assert get_res_a.status_code == 200
    assert get_res_a.json()["assessment_id"] == assessment_id

