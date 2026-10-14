"""Comprehensive test suite for the assessment API pipeline (Phase 5).

Covers:
- End-to-end assessment creation, listing, retrieval, and deletion.
- PRD Scenarios 1 to 5.
- Privacy-by-default transcript consent enforcement.
- Input validation and honest scoring guarantees.
"""



def _get_auth_headers(client, email="test_user@example.com"):
    """Helper to register/login and return Authorization header."""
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
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_assessment_end_to_end(client):
    """POST /api/assessments returns complete explainable assessment payload."""
    headers = _get_auth_headers(client, "assess_e2e@example.com")

    payload = {
        "transcript": "Hello, this is just a quick check in from the office.",
        "reported_caller_number": "+919876543210",
        "claimed_identity": "Colleague",
        "channel": "cellular_call",
        "metadata_source": "user_entered",
        "consent_to_store_transcript": True,
    }

    res = client.post("/api/assessments", json=payload, headers=headers)
    assert res.status_code == 201

    data = res.json()
    assert "assessment_id" in data
    assert "user_id" in data
    assert "created_at" in data
    assert 0 <= data["risk_score"] <= 100
    assert data["risk_level"] in ["Low", "Medium", "High", "Critical"]
    assert isinstance(data["contributions"], list)
    assert isinstance(data["group_scores"], dict)
    assert isinstance(data["uncapped_group_scores"], dict)
    assert isinstance(data["missing_data"], list)
    assert isinstance(data["safety_overrides"], list)
    assert "mandatory_warning" in data
    assert len(data["recommended_action"]) > 0
    assert isinstance(data["verification_steps"], list)
    assert len(data["limitations_notice"]) > 0
    assert data["transcript"] == payload["transcript"]
    assert data["consent_to_store_transcript"] is True


def test_scenario_1_known_contact_routine(client):
    """PRD Scenario 1: Known contact, routine request -> Low risk."""
    headers = _get_auth_headers(client, "scenario1@example.com")

    # Save Alice as trusted contact
    contact_res = client.post(
        "/api/contacts",
        json={
            "display_name": "Alice Sharma",
            "relationship": "Sister",
            "verified_numbers": ["+919876543210"],
            "preferred_channels": ["cellular_call"],
        },
        headers=headers,
    )
    assert contact_res.status_code == 201

    # Routine call from Alice's verified number
    assess_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Hey, are we still meeting for lunch today? Let me know when you leave.",
            "reported_caller_number": "+919876543210",
            "claimed_identity": "Alice Sharma",
            "channel": "cellular_call",
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert assess_res.status_code == 201
    result = assess_res.json()

    assert result["risk_score"] < 25
    assert result["risk_level"] == "Low"
    assert result["mandatory_warning"] is False
    reason_codes = [c["reason_code"] for c in result["contributions"]]
    assert "REL_NUMBER_MATCHES_SAVED_CONTACT" in reason_codes


def test_scenario_2_unknown_caller_urgent_transfer(client):
    """PRD Scenario 2: Unknown caller claiming to be son, urgent money transfer -> High/Critical risk with callback guidance."""
    headers = _get_auth_headers(client, "scenario2@example.com")

    # Save son Rohan in contacts with his legitimate number
    client.post(
        "/api/contacts",
        json={
            "display_name": "Rohan",
            "relationship": "Son",
            "verified_numbers": ["+919876543211"],
            "preferred_channels": ["cellular_call"],
        },
        headers=headers,
    )

    # Call from unknown number claiming to be Rohan with urgent money transfer
    assess_res = client.post(
        "/api/assessments",
        json={
            "transcript": (
                "Dad, it's urgent, I had an accident and lost my phone! "
                "Please send ₹50,000 immediately to this new account via UPI!"
            ),
            "reported_caller_number": "+919999988888",
            "claimed_identity": "Rohan",
            "channel": "cellular_call",
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert assess_res.status_code == 201
    result = assess_res.json()

    assert result["risk_score"] >= 50
    assert result["risk_level"] in ["High", "Critical"]
    reason_codes = [c["reason_code"] for c in result["contributions"]]
    assert "REL_NUMBER_UNKNOWN_CLAIMED_TRUSTED" in reason_codes
    assert "REQ_MONEY_TRANSFER" in reason_codes
    assert "REQ_NEW_DESTINATION" in reason_codes
    assert "BEH_URGENCY_LANGUAGE" in reason_codes

    # Callback guidance must be present in recommendations
    combined_steps = " ".join(result["verification_steps"]).lower()
    rec_action = result["recommended_action"].lower()
    assert (
        "call" in combined_steps
        or "saved" in combined_steps
        or "callback" in rec_action
        or "contact" in rec_action
    )


def test_scenario_3_otp_pin_request_critical_override(client):
    """PRD Scenario 3: OTP / PIN request -> Forces Critical risk with mandatory warning banner."""
    headers = _get_auth_headers(client, "scenario3@example.com")

    assess_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Hello sir, please share the OTP code you just received on your mobile.",
            "reported_caller_number": "+919876543299",
            "claimed_identity": "Bank Executive",
            "channel": "cellular_call",
            "consent_to_store_transcript": False,
        },
        headers=headers,
    )
    assert assess_res.status_code == 201
    result = assess_res.json()

    # Rule P7: Force Critical level and mandatory warning
    assert result["risk_level"] == "Critical"
    assert result["mandatory_warning"] is True
    override_codes = [o["reason_code"] for o in result["safety_overrides"]]
    assert "OVERRIDE_OTP" in override_codes


def test_scenario_4_caller_number_matches_different_contact(client):
    """PRD Scenario 4: Caller number matches a different contact than claimed -> High mismatch (+25 pts)."""
    headers = _get_auth_headers(client, "scenario4@example.com")

    # Alice and Bob saved
    client.post(
        "/api/contacts",
        json={
            "display_name": "Alice",
            "relationship": "Friend",
            "verified_numbers": ["+919876543210"],
        },
        headers=headers,
    )
    client.post(
        "/api/contacts",
        json={
            "display_name": "Bob",
            "relationship": "Colleague",
            "verified_numbers": ["+919876543211"],
        },
        headers=headers,
    )

    # Calling from Bob's number but claiming to be Alice
    assess_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Hi, this is Alice speaking.",
            "reported_caller_number": "+919876543211",
            "claimed_identity": "Alice",
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert assess_res.status_code == 201
    result = assess_res.json()

    reason_codes = [c["reason_code"] for c in result["contributions"]]
    assert "REL_NUMBER_MATCHES_OTHER_CONTACT" in reason_codes
    other_contrib = next(
        c
        for c in result["contributions"]
        if c["reason_code"] == "REL_NUMBER_MATCHES_OTHER_CONTACT"
    )
    assert other_contrib["points"] == 25


def test_scenario_5_no_contacts_honest_score(client):
    """PRD Scenario 5: No contacts saved -> Honest score with missing_data flag, 0 point penalty."""
    headers = _get_auth_headers(client, "scenario5@example.com")

    assess_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Good morning, just checking if your package was delivered.",
            "reported_caller_number": "+919876543999",
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert assess_res.status_code == 201
    result = assess_res.json()

    # Honest missing data flag
    missing = " ".join(result["missing_data"]).lower()
    assert "no trusted contacts saved" in missing

    # Insufficient data rule adds 0 points
    reason_codes = [c["reason_code"] for c in result["contributions"]]
    if "REL_INSUFFICIENT_CONTACT_DATA" in reason_codes:
        insuf_contrib = next(
            c
            for c in result["contributions"]
            if c["reason_code"] == "REL_INSUFFICIENT_CONTACT_DATA"
        )
        assert insuf_contrib["points"] == 0


def test_privacy_consent_false_omits_transcript(client, mock_db):
    """Privacy by Default: Transcript is NOT stored in DB when consent_to_store_transcript is false."""
    headers = _get_auth_headers(client, "privacy_off@example.com")
    secret_text = "This is confidential health dialogue that must never be persisted."

    res = client.post(
        "/api/assessments",
        json={
            "transcript": secret_text,
            "consent_to_store_transcript": False,
        },
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()

    # Response transcript must be None
    assert data["transcript"] is None
    assessment_id = data["assessment_id"]

    # Verify directly in database collection
    db_doc = next(
        (
            d
            for d in mock_db.assessments.docs
            if d.get("assessment_id") == assessment_id
        ),
        None,
    )
    assert db_doc is not None
    assert db_doc.get("transcript") is None


def test_privacy_consent_true_stores_transcript(client, mock_db):
    """When consent_to_store_transcript is true, transcript is stored and returned."""
    headers = _get_auth_headers(client, "privacy_on@example.com")
    consented_text = "Consented transcript for research and reference."

    res = client.post(
        "/api/assessments",
        json={
            "transcript": consented_text,
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()

    assert data["transcript"] == consented_text
    assessment_id = data["assessment_id"]

    db_doc = next(
        (
            d
            for d in mock_db.assessments.docs
            if d.get("assessment_id") == assessment_id
        ),
        None,
    )
    assert db_doc is not None
    assert db_doc.get("transcript") == consented_text


def test_list_and_get_single_and_delete_assessment(client):
    """CRUD operations for assessments: list, get, delete."""
    headers = _get_auth_headers(client, "crud_assess@example.com")

    # Create two assessments
    res1 = client.post(
        "/api/assessments",
        json={"transcript": "First assessment interaction."},
        headers=headers,
    )
    res2 = client.post(
        "/api/assessments",
        json={"transcript": "Second assessment interaction."},
        headers=headers,
    )
    id1 = res1.json()["assessment_id"]
    id2 = res2.json()["assessment_id"]

    # List assessments
    list_res = client.get("/api/assessments", headers=headers)
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) >= 2
    item_ids = [it["assessment_id"] for it in items]
    assert id1 in item_ids
    assert id2 in item_ids

    # Get single assessment
    get_res = client.get(f"/api/assessments/{id1}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["assessment_id"] == id1

    # Delete assessment
    del_res = client.delete(f"/api/assessments/{id1}", headers=headers)
    assert del_res.status_code == 204

    # Subsequent GET returns 404
    get_after_del = client.get(f"/api/assessments/{id1}", headers=headers)
    assert get_after_del.status_code == 404

    # Second assessment still exists
    get2 = client.get(f"/api/assessments/{id2}", headers=headers)
    assert get2.status_code == 200


def test_get_nonexistent_assessment_returns_404(client):
    """Querying a non-existent assessment returns 404."""
    headers = _get_auth_headers(client, "nonexistent@example.com")
    res = client.get(
        "/api/assessments/00000000-0000-0000-0000-000000000000", headers=headers
    )
    assert res.status_code == 404


def test_delete_nonexistent_assessment_returns_404(client):
    """Deleting a non-existent assessment returns 404."""
    headers = _get_auth_headers(client, "del_nonexistent@example.com")
    res = client.delete(
        "/api/assessments/00000000-0000-0000-0000-000000000000", headers=headers
    )
    assert res.status_code == 404


def test_create_assessment_from_audio_success(client):
    """POST /api/assessments/audio accepts audio file, transcribes via ASR, and returns assessment."""
    headers = _get_auth_headers(client, "audio_user@example.com")

    audio_bytes = b"RIFF....WAVEfmt ....data...."
    files = {"file": ("call_sample.wav", audio_bytes, "audio/wav")}
    data = {
        "reported_caller_number": "+919876543210",
        "claimed_identity": "Bank Officer",
        "channel": "cellular_call",
        "consent_to_store_transcript": "true",
    }

    # Patch get_asr_provider to return FakeASR with test transcript
    from unittest.mock import patch

    from app.core.audio.asr import FakeASR

    test_transcript = "Hello, please transfer the money to my account immediately."
    fake_asr = FakeASR(canned_text=test_transcript)

    with patch("app.api.routes_assessments.get_asr_provider", return_value=fake_asr):
        res = client.post(
            "/api/assessments/audio",
            files=files,
            data=data,
            headers=headers,
        )

    assert res.status_code == 201
    result = res.json()
    assert result["transcript"] == test_transcript
    assert 0 <= result["risk_score"] <= 100
    assert result["risk_level"] in ["Low", "Medium", "High", "Critical"]
    assert "REQ_MONEY_TRANSFER" in [c["reason_code"] for c in result["contributions"]]


def test_create_assessment_from_audio_invalid_extension(client):
    """Uploading a non-audio file returns 400 Bad Request."""
    headers = _get_auth_headers(client, "bad_ext@example.com")
    files = {"file": ("script.py", b"print('hello')", "text/plain")}

    res = client.post("/api/assessments/audio", files=files, headers=headers)
    assert res.status_code == 400
    assert "Unsupported audio format" in res.json()["detail"]


def test_create_assessment_from_audio_empty_file(client):
    """Uploading an empty audio file returns 400 Bad Request."""
    headers = _get_auth_headers(client, "empty_audio@example.com")
    files = {"file": ("empty.mp3", b"", "audio/mpeg")}

    res = client.post("/api/assessments/audio", files=files, headers=headers)
    assert res.status_code == 400
    assert "empty" in res.json()["detail"].lower()


def test_create_assessment_from_audio_with_voice_spoof_detection(client):
    """Voice spoof detection contributes to voice group score and is stored in response."""
    from unittest.mock import AsyncMock, patch

    from app.core.audio.asr import FakeASR
    from app.services.voice_analysis_service import VoiceAnalysisResult

    headers = _get_auth_headers(client, "voice_spoof@example.com")
    files = {"file": ("recording.wav", b"FAKE-WAV-HEADER-DATA", "audio/wav")}
    data = {
        "channel": "cellular_call",
        "consent_to_store_transcript": "false",
    }

    fake_asr = FakeASR(canned_text="Hello, this is your bank.")
    mock_voice = VoiceAnalysisResult(
        success=True,
        status="success",
        analyzed=True,
        spoof_score=0.9,
        summary={"spoof_detected": True, "spoof_score": 0.9},
        dhwani={"prediction": "spoof", "confidence": 0.88},
        aasist={"prediction": "spoof", "confidence": 0.92},
        interpretation_note="Anomalous phase artifacts detected",
    )

    with (
        patch("app.api.routes_assessments.get_asr_provider", return_value=fake_asr),
        patch(
            "app.api.routes_assessments.voice_analysis_service.analyze_voice",
            new_callable=AsyncMock,
        ) as mock_analyze,
    ):
        mock_analyze.return_value = mock_voice

        res = client.post(
            "/api/assessments/audio",
            files=files,
            data=data,
            headers=headers,
        )

    assert res.status_code == 201
    result = res.json()
    assert result["group_scores"]["voice"] > 0
    assert "VOICE_SPOOF_SIGNAL" in [c["reason_code"] for c in result["contributions"]]
    assert result["voice_analysis"] is not None
    assert result["voice_analysis"]["spoof_score"] == 0.9
    assert result["voice_analysis"]["analyzed"] is True


def test_create_assessment_from_audio_with_voice_service_failure_graceful_partial(
    client,
):
    """When remote voice analysis fails (timeout/unreachable), assessment succeeds partially with 0 voice points."""
    from unittest.mock import AsyncMock, patch

    from app.core.audio.asr import FakeASR
    from app.services.voice_analysis_service import VoiceAnalysisResult

    headers = _get_auth_headers(client, "voice_fail@example.com")
    files = {"file": ("recording.wav", b"FAKE-WAV-DATA", "audio/wav")}
    data = {
        "channel": "cellular_call",
        "consent_to_store_transcript": "false",
    }

    fake_asr = FakeASR(canned_text="Good morning, checking in on the report.")
    mock_failed_voice = VoiceAnalysisResult(
        success=False,
        status="timeout",
        analyzed=False,
        spoof_score=None,
        error_message="Voice analysis request timed out after 45.0s.",
    )

    with (
        patch("app.api.routes_assessments.get_asr_provider", return_value=fake_asr),
        patch(
            "app.api.routes_assessments.voice_analysis_service.analyze_voice",
            new_callable=AsyncMock,
        ) as mock_analyze,
    ):
        mock_analyze.return_value = mock_failed_voice

        res = client.post(
            "/api/assessments/audio",
            files=files,
            data=data,
            headers=headers,
        )

    assert res.status_code == 201
    result = res.json()
    # Missing data explicitly explains unavailable voice evidence
    assert any(
        "Voice authenticity analysis unavailable" in m for m in result["missing_data"]
    )
    # Voice group score must be 0 (no penalty for unavailable evidence, Rule P5)
    assert result["group_scores"]["voice"] == 0
    assert result["voice_analysis"]["status"] == "timeout"


def test_escalate_assessment_success(client):
    """Emergency escalation generates forensic incident ticket and transfer instructions."""
    headers = _get_auth_headers(client, "escalate_user@example.com")
    create_res = client.post(
        "/api/assessments",
        json={
            "transcript": "Transfer 50000 rupees immediately to this UPI ID or your account will be frozen.",
            "reported_caller_number": "+919876543210",
            "claimed_identity": "Police Officer",
            "consent_to_store_transcript": True,
        },
        headers=headers,
    )
    assert create_res.status_code == 201
    assessment_id = create_res.json()["assessment_id"]

    escalate_res = client.post(
        f"/api/assessments/{assessment_id}/escalate",
        json={
            "department": "national_cyber_crime_helpline_1930",
            "transfer_method": "conference_bridge",
            "notes": "Suspect is aggressively threatening immediate arrest.",
        },
        headers=headers,
    )
    assert escalate_res.status_code == 200
    data = escalate_res.json()

    assert data["assessment_id"] == assessment_id
    assert data["ticket_id"].startswith("INC-")
    assert data["dial_number"] == "1930"
    assert "1930" in data["department_name"]
    assert "Add Call / Merge Call" in data["conference_instructions"]
    assert data["status"] == "dispatched"
    assert data["evidence_summary"]["caller_phone_number"] == "+919876543210"
    assert data["evidence_summary"]["notes"] == "Suspect is aggressively threatening immediate arrest."

