/* TrustLine frontend type definitions — mirrors backend schemas. */

/* ── Auth ─────────────────────────────────────────────────── */

export interface UserResponse {
  user_id: string;
  email: string;
  display_name: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  database: string;
}

/* ── Contact types (Phase 2) ──────────────────────────────── */

export interface ContactResponse {
  contact_id: string;
  user_id: string;
  display_name: string;
  relationship: string;
  verified_numbers: string[];
  preferred_channels: string[];
  last_verified_at: string | null;
  verification_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactCreate {
  display_name: string;
  relationship: string;
  verified_numbers: string[];
  preferred_channels?: string[];
  notes?: string;
}

export interface ContactUpdate {
  display_name?: string;
  relationship?: string;
  verified_numbers?: string[];
  preferred_channels?: string[];
  notes?: string;
}

/* ── Assessment types (Phase 6) ───────────────────────────── */

/** Channel options matching backend enum */
export type Channel =
  | "cellular_call"
  | "whatsapp"
  | "sms"
  | "telegram"
  | "video_call"
  | "email"
  | "unknown";

/** Risk levels from PRD scoring thresholds */
export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

/** A single scored reason from the risk engine */
export interface RiskReason {
  code: string;      // e.g. "REL_UNKNOWN_NUMBER_CLAIMS_CONTACT"
  points: number;    // contribution to score
  text: string;      // human-readable explanation
}

/** Uncertainty and transcript confidence data */
export interface UncertaintyInfo {
  transcript_confidence: number | null;  // 0.0-1.0 or null if not run
  extraction_confidence: number | null;  // 0.0-1.0 or null if not run
}

export interface ContributionItem {
  rule_id?: string;
  group?: string;
  points: number;
  reason_code: string;
  reason_text: string;
}

export interface VoiceModelMetric {
  model: string;
  output_0_score_percent?: number;
  output_1_score_percent?: number;
  favored_output?: number;
  prediction?: string;
  confidence?: number;
}

export interface VoiceAnalysisData {
  success: boolean;
  status: string;
  analyzed?: boolean;
  spoof_score?: number | null;
  transcript?: string | null;
  transcript_from_colab?: string | null;
  request_id?: string | null;
  call_duration_seconds?: number | null;
  voice_analysis_result?: string | null;
  models_agree?: boolean | null;
  favored_output?: number | null;
  average_model_score_percent?: number | null;
  score_label?: string | null;
  models?: VoiceModelMetric[];
  summary?: any;
  dhwani?: any;
  aasist?: any;
  scam_content_analysis?: {
    status?: string;
    message?: string;
  } | null;
  recommended_action?: string | null;
  interpretation_note?: string | null;
  error_message?: string | null;
}

/** Second-stage Laya content/text risk analysis output */
export interface LayaAnalysisData {
  success: boolean;
  status: string;                            // success | not_configured | timeout | ...
  dynamic_trust_score?: number | null;       // 0–100 raw model score
  risk_level?: string | null;               // "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  red_flags_detected?: string[];
  explanation?: string | null;
  cross_channel_verification_required?: boolean;
  recommended_actions?: string[];
  error_message?: string | null;
}

/** Full assessment result returned from backend */
export interface AssessmentResponse {
  assessment_id: string;
  user_id: string;
  reported_caller_number?: string | null;
  claimed_identity?: string | null;
  channel: Channel;
  call_timestamp?: string | null;
  metadata_source: string;          // "user_entered", "audio_upload", etc.
  risk_score: number;               // 0–100 (never called "fraud probability")
  risk_level: RiskLevel;
  mandatory_warning: boolean;       // true if OTP/PIN/password requested
  reasons?: RiskReason[];
  contributions?: ContributionItem[];
  group_scores?: Record<string, number>;
  uncapped_group_scores?: Record<string, number>;
  missing_data: string[];           // e.g. ["spoof_analysis_not_run"]
  uncertainty?: UncertaintyInfo | null;
  recommended_action: string;
  verification_steps?: string[];
  limitations?: string;              // standing limitation notice text
  limitations_notice?: string;
  voice_analysis?: VoiceAnalysisData | null;
  laya_analysis?: LayaAnalysisData | null;
  transcript?: string | null;        // only if consent_to_store_transcript=true
  created_at: string;
}

/** List item for dashboard/history views */
export interface AssessmentListItem {
  assessment_id: string;
  reported_caller_number: string;
  claimed_identity: string;
  channel: Channel;
  risk_score: number;
  risk_level: RiskLevel;
  mandatory_warning: boolean;
  created_at: string;
}

/** Request body for creating an assessment (transcript mode) */
export interface AssessmentCreateRequest {
  transcript: string;
  reported_caller_number: string;
  claimed_identity: string;
  channel: Channel;
  call_timestamp?: string;           // ISO 8601, optional
  consent_to_store_transcript: boolean;
  metadata_source?: string;          // defaults to "user_entered"
}

/* ── Verification types (Phase 7) ─────────────────────────── */

export type VerificationOutcome = "succeeded" | "failed" | "not_attempted";

export interface VerificationCreate {
  method: string;                    // e.g. "callback_on_saved_number"
  outcome: VerificationOutcome;
}

export interface VerificationEvent {
  verification_id: string;
  assessment_id: string;
  user_id: string;
  method: string;
  outcome: VerificationOutcome;
  verified_at: string;
}

/** Reassessment result returned after recording a verification */
export interface ReassessmentResponse extends AssessmentResponse {
  verification_event: VerificationEvent;
}

/* ── Emergency Escalation & Call Transfer types ─────────────── */

export interface EmergencyEscalationRequest {
  department?: string;               // national_cyber_crime_helpline_1930 | local_police_cyber_cell
  transfer_method?: string;          // conference_bridge | direct_dispatch | sos_alert
  caller_phone_number?: string;
  notes?: string;
}

export interface EmergencyEscalationResponse {
  ticket_id: string;
  assessment_id: string;
  department_name: string;
  dial_number: string;
  conference_instructions: string;
  status: string;
  escalated_at: string;
  evidence_summary: {
    claimed_identity?: string;
    caller_phone_number?: string;
    risk_score?: number;
    risk_level?: string;
    dhwani_ai_likelihood_percent?: number;
    dhwani_verdict?: string;
    mandatory_warning_otp?: boolean;
    recommended_action?: string;
    notes?: string;
  };
}


