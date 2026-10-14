"""Assessment orchestration service.

Enforces:
- Rule P10 & FR-RE-5: All scoring logic remains strictly inside core/risk/;
  AssessmentService only orchestrates and persists.
- Privacy by Default (Rule 10 & FR-PV-3): Raw transcripts are never stored unless
  consent_to_store_transcript is True.
- Object-Level Authorization (FR-AC-2): All operations strictly scoped to authenticated user_id.
"""

import uuid
from datetime import datetime, timezone
from typing import Any

from app.core.analysis.behavior_analyzer import BehaviorAnalyzer
from app.core.analysis.request_analyzer import RequestAnalyzer
from app.core.risk.engine import RiskEngine
from app.core.risk.models import Signals
from app.core.trust_graph.identity_check import check_identity
from app.db.repositories import assessments as assessment_repo
from app.db.repositories import contacts as contacts_repo
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentListItemResponse,
    AssessmentResponse,
    EmergencyEscalationRequest,
    EmergencyEscalationResponse,
)
from app.services.laya_service import LayaAnalysisResult
from app.services.voice_analysis_service import VoiceAnalysisResult


class AssessmentService:
    """Orchestrates end-to-end fraud assessment for an interaction."""

    def __init__(self) -> None:
        self.request_analyzer = RequestAnalyzer()
        self.behavior_analyzer = BehaviorAnalyzer()
        self.risk_engine = RiskEngine()

    async def create_assessment(
        self,
        user_id: str,
        request_data: AssessmentCreateRequest,
        voice_result: VoiceAnalysisResult | None = None,
        laya_result: LayaAnalysisResult | None = None,
    ) -> AssessmentResponse:
        """Create and persist a new fraud risk assessment."""
        # 1. Load user's trusted contacts
        contacts = await contacts_repo.list_contacts(user_id)

        # 2. Check identity against trusted contacts
        identity_signals = check_identity(
            contacts=contacts,
            reported_number=request_data.reported_caller_number,
            claimed_identity=request_data.claimed_identity,
            channel=request_data.channel,
            metadata_source=request_data.metadata_source,
        )

        # 3. Analyze transcript text for request signals
        req_result = self.request_analyzer.analyze(request_data.transcript)

        # 4. Analyze contextual behavior and anomalies
        has_contacts = len(contacts) > 0 and not identity_signals.insufficient_data
        has_claimed_identity = bool(
            request_data.claimed_identity and request_data.claimed_identity.strip()
        )
        has_reported_number = bool(
            request_data.reported_caller_number
            and request_data.reported_caller_number.strip()
        )

        beh_result = self.behavior_analyzer.analyze(
            call_timestamp=request_data.call_timestamp,
            amount_inr=req_result.amount_inr,
            number_matches_other_contact=identity_signals.number_matches_other_contact,
            claimed_identity_mismatch=(
                has_claimed_identity
                and not identity_signals.claimed_identity_matches_contact
            ),
            channel_is_known=(
                identity_signals.channel_is_known if has_claimed_identity else True
            ),
            channel_sudden_change=False,
            user_baseline_available=False,
        )

        # 5. Assemble unified Signals model
        missing_items: list[str] = []
        if not has_reported_number:
            missing_items.append("Caller phone number not provided")
        if not has_claimed_identity:
            missing_items.append("No claimed caller identity provided")
        if req_result.amount_is_uncertain:
            missing_items.append(
                "Extracted monetary amount is approximate or uncertain"
            )

        number_unknown = not has_reported_number or (
            not identity_signals.number_matches_saved_contact
            and not identity_signals.number_matches_other_contact
        )

        # Process voice analysis evidence if provided
        voice_analyzed = False
        spoof_score: float | None = None
        voice_doc_data: dict[str, Any] | None = None

        if voice_result is not None:
            voice_doc_data = voice_result.to_dict()
            if voice_result.success and voice_result.analyzed:
                voice_analyzed = True
                spoof_score = voice_result.spoof_score
            elif not voice_result.success:
                reason = voice_result.error_message or f"status {voice_result.status}"
                missing_items.append(
                    f"Voice authenticity analysis unavailable ({reason})"
                )

        # Process Laya second-stage content risk analysis if provided
        laya_doc_data: dict[str, Any] | None = None

        # Laya-derived boolean signals — extracted so they can feed into the RiskEngine.
        # The regex-based RequestAnalyzer and the Laya AI model are complementary sources;
        # a signal is considered present if *either* source detects it (Rule P3).
        laya_urgency = False
        laya_secrecy = False
        laya_threatening = False
        laya_money_transfer = False
        laya_confidential_info = False
        laya_otp = False
        laya_password_pin = False

        if laya_result is not None:
            laya_doc_data = laya_result.to_dict()
            if not laya_result.success:
                reason = laya_result.error_message or f"status {laya_result.status}"
                missing_items.append(
                    f"Content risk analysis unavailable ({reason})"
                )
            else:
                # Normalise red_flag strings to lowercase for keyword matching
                flags_lower = [f.lower() for f in laya_result.red_flags_detected]

                def _any_flag(*keywords: str) -> bool:
                    return any(
                        any(kw in flag for kw in keywords)
                        for flag in flags_lower
                    )

                laya_urgency = (
                    _any_flag("urgency", "urgent", "pressure", "immediate", "hurry", "rush")
                    or laya_result.cross_channel_verification_required
                )
                laya_secrecy = _any_flag("secrecy", "secret", "confidential", "isolat", "dont tell", "don't tell")
                laya_threatening = _any_flag("threat", "coer", "intimidat", "legal action", "arrest", "police", "jail")
                laya_money_transfer = _any_flag("payment", "money", "transfer", "fund", "deposit", "invest", "lottery", "prize", "won", "winning")
                laya_confidential_info = _any_flag("personal info", "identity", "document", "aadhaar", "pan", "cvv", "card detail")
                laya_otp = _any_flag("otp", "one-time", "one time", "verification code")
                laya_password_pin = _any_flag("password", "pin", "mpin", "atm pin")

                # If Laya reports HIGH or CRITICAL but none of the keyword flags fired,
                # treat that as a generic urgency signal so the score is never left at
                # its baseline when the AI explicitly flags elevated risk.
                if laya_result.risk_level in ("HIGH", "CRITICAL") and not any([
                    laya_urgency, laya_secrecy, laya_threatening,
                    laya_money_transfer, laya_confidential_info,
                    laya_otp, laya_password_pin,
                ]):
                    laya_urgency = True

        signals = Signals(
            number_matches_saved_contact=identity_signals.number_matches_saved_contact,
            claimed_identity_matches_contact=identity_signals.claimed_identity_matches_contact,
            number_matches_other_contact=identity_signals.number_matches_other_contact,
            number_unknown=number_unknown,
            no_claimed_identity=not has_claimed_identity,
            channel_is_known=(
                identity_signals.channel_is_known if has_claimed_identity else True
            ),
            channel_unknown=(
                not identity_signals.channel_is_known
                if (has_claimed_identity and request_data.channel)
                else False
            ),
            channel_sudden_change=False,
            no_contacts_available=not has_contacts,
            identity_independently_verified=False,
            # Request signals: regex OR Laya AI
            money_transfer_requested=req_result.money_transfer.detected or laya_money_transfer,
            new_destination=req_result.new_destination.detected,
            unusual_amount=beh_result.unusual_amount,
            confidential_info_requested=req_result.confidential_info.detected or laya_confidential_info,
            otp_requested=req_result.otp_request.detected or laya_otp,
            password_pin_requested=req_result.password_request.detected or laya_password_pin,
            # Behavioral signals: regex OR Laya AI
            urgency_detected=req_result.urgency.detected or laya_urgency,
            secrecy_detected=req_result.secrecy.detected or laya_secrecy,
            threatening_language_detected=req_result.threatening.detected or laya_threatening,
            unusual_time=beh_result.unusual_time,
            voice_analyzed=voice_analyzed,
            spoof_score=spoof_score,
            missing_data_items=missing_items,
        )

        # 6. Execute scoring via pure RiskEngine (Rule P10)
        risk_result = self.risk_engine.assess(signals)

        # 7. Privacy by default: persist transcript ONLY if explicit consent granted
        stored_transcript = (
            request_data.transcript
            if request_data.consent_to_store_transcript
            else None
        )

        # 8. Assemble persistent document
        assessment_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        doc: dict[str, Any] = {
            "assessment_id": assessment_id,
            "user_id": user_id,
            "created_at": now,
            "risk_score": risk_result.risk_score,
            "risk_level": risk_result.risk_level.value,
            "contributions": [
                {
                    "rule_id": c.rule_id,
                    "group": c.group,
                    "points": c.points,
                    "reason_code": c.reason_code,
                    "reason_text": c.reason_text,
                }
                for c in risk_result.contributions
            ],
            "reasons": [
                {
                    "code": c.reason_code,
                    "points": c.points,
                    "text": c.reason_text,
                }
                for c in risk_result.contributions
            ],
            "group_scores": risk_result.group_scores,
            "uncapped_group_scores": risk_result.uncapped_group_scores,
            "missing_data": risk_result.missing_data,
            "safety_overrides": [
                {
                    "rule_id": o.rule_id,
                    "reason_code": o.reason_code,
                    "reason_text": o.reason_text,
                    "mandatory_warning": o.mandatory_warning,
                }
                for o in risk_result.safety_overrides
            ],
            "mandatory_warning": risk_result.mandatory_warning,
            "recommended_action": risk_result.recommended_action,
            "verification_steps": risk_result.verification_steps,
            "limitations_notice": risk_result.limitations_notice,
            "limitations": risk_result.limitations_notice,
            "reported_caller_number": request_data.reported_caller_number,
            "claimed_identity": request_data.claimed_identity,
            "channel": request_data.channel,
            "call_timestamp": request_data.call_timestamp,
            "metadata_source": request_data.metadata_source,
            "consent_to_store_transcript": request_data.consent_to_store_transcript,
            "transcript": stored_transcript,
            "voice_analysis": voice_doc_data,
            "laya_analysis": laya_doc_data,
        }

        # 9. Persist to MongoDB
        await assessment_repo.create(doc)

        # 10. Return validated response model
        return AssessmentResponse(**doc)

    async def get_assessment(
        self, assessment_id: str, user_id: str
    ) -> AssessmentResponse | None:
        """Fetch a single assessment scoped to user_id."""
        doc = await assessment_repo.get_by_id(assessment_id, user_id)
        if not doc:
            return None
        if "reasons" not in doc and "contributions" in doc:
            doc["reasons"] = [
                {
                    "code": c.get("reason_code", ""),
                    "points": c.get("points", 0),
                    "text": c.get("reason_text", ""),
                }
                for c in doc["contributions"]
            ]
        if "limitations" not in doc:
            doc["limitations"] = doc.get("limitations_notice", "")
        return AssessmentResponse(**doc)

    async def list_assessments(
        self, user_id: str, limit: int = 50, skip: int = 0
    ) -> list[AssessmentListItemResponse]:
        """List assessments for user_id in reverse chronological order."""
        docs = await assessment_repo.list_by_user(user_id, limit=limit, skip=skip)
        return [
            AssessmentListItemResponse(
                assessment_id=d["assessment_id"],
                user_id=d["user_id"],
                created_at=d["created_at"],
                risk_score=d["risk_score"],
                risk_level=d["risk_level"],
                mandatory_warning=d.get("mandatory_warning", False),
                reported_caller_number=d.get("reported_caller_number"),
                claimed_identity=d.get("claimed_identity"),
                channel=d.get("channel", "cellular_call"),
                recommended_action=d.get("recommended_action", ""),
            )
            for d in docs
        ]

    async def delete_assessment(self, assessment_id: str, user_id: str) -> bool:
        """Delete an assessment scoped to user_id."""
        return await assessment_repo.delete(assessment_id, user_id)

    async def escalate_assessment(
        self,
        assessment_id: str,
        user_id: str,
        escalation_request: EmergencyEscalationRequest,
    ) -> EmergencyEscalationResponse | None:
        """Create a tamper-evident forensic incident ticket and return transfer instructions."""
        doc = await assessment_repo.get_by_id(assessment_id, user_id)
        if not doc:
            return None

        dept_info = {
            "national_cyber_crime_helpline_1930": {
                "name": "National Cyber Crime Reporting Portal (Helpline 1930)",
                "dial_number": "1930",
            },
            "local_police_cyber_cell": {
                "name": "Local Police Emergency Dispatch & Cyber Cell (112)",
                "dial_number": "112",
            },
            "forensic_lab": {
                "name": "Audio Forensics & Anti-Spoofing Verification Desk",
                "dial_number": "+918000001930",
            },
        }

        selected_dept = dept_info.get(
            escalation_request.department,
            dept_info["national_cyber_crime_helpline_1930"],
        )

        ticket_id = f"INC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        va = doc.get("voice_analysis") or {}
        dhwani = va.get("dhwani") or {}
        dhwani_pct = dhwani.get("output_1_score_percent")
        if dhwani_pct is None and isinstance(va.get("spoof_score"), (int, float)):
            dhwani_pct = round(va["spoof_score"] * 100, 1)

        evidence_summary = {
            "claimed_identity": doc.get("claimed_identity") or "Unidentified Caller",
            "caller_phone_number": (
                escalation_request.caller_phone_number
                or doc.get("reported_caller_number")
                or "Unknown / Masked"
            ),
            "risk_score": doc.get("risk_score", 0),
            "risk_level": doc.get("risk_level", "Low"),
            "dhwani_ai_likelihood_percent": dhwani_pct if dhwani_pct is not None else 0.0,
            "dhwani_verdict": (
                "Synthetic AI Voice" if (dhwani_pct or 0) >= 50 else "Natural Human Voice"
            ),
            "mandatory_warning_otp": doc.get("mandatory_warning", False),
            "recommended_action": doc.get("recommended_action", ""),
            "notes": escalation_request.notes,
        }

        escalation_doc = {
            "ticket_id": ticket_id,
            "assessment_id": assessment_id,
            "department": escalation_request.department,
            "department_name": selected_dept["name"],
            "dial_number": selected_dept["dial_number"],
            "transfer_method": escalation_request.transfer_method,
            "conference_instructions": (
                f"1. Tap 'Call Officer Now' to dial {selected_dept['dial_number']}. "
                "2. On your mobile phone screen, tap 'Add Call / Merge Call' to bridge the cyber investigator into the suspicious conversation in real time. "
                f"3. Quote Forensic Reference #{ticket_id} to the investigating officer."
            ),
            "status": "dispatched",
            "escalated_at": datetime.now(timezone.utc),
            "evidence_summary": evidence_summary,
        }

        await assessment_repo.record_escalation(assessment_id, user_id, escalation_doc)

        return EmergencyEscalationResponse(
            ticket_id=ticket_id,
            assessment_id=assessment_id,
            department_name=selected_dept["name"],
            dial_number=selected_dept["dial_number"],
            conference_instructions=escalation_doc["conference_instructions"],
            status="dispatched",
            escalated_at=escalation_doc["escalated_at"],
            evidence_summary=evidence_summary,
        )

