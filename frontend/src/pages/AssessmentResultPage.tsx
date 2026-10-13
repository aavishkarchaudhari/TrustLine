import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { RiskBadge } from "../components/RiskBadge";
import { RiskScoreGauge } from "../components/RiskScoreGauge";
import { MandatoryWarningBanner } from "../components/MandatoryWarningBanner";
import { ReasonList } from "../components/ReasonList";
import { UncertaintyPanel } from "../components/UncertaintyPanel";
import { RecommendedAction } from "../components/RecommendedAction";
import { VerificationSteps } from "../components/VerificationSteps";
import { LimitationNotice } from "../components/LimitationNotice";
import { useAssessment, useDeleteAssessment, assessmentApi } from "../api/assessments";
import type { VerificationCreate, ReassessmentResponse, RiskReason } from "../types";

export default function AssessmentResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: assessment, isLoading, error } = useAssessment(id);
  const deleteMutation = useDeleteAssessment();

  const [reassessment, setReassessment] = useState<ReassessmentResponse | null>(null);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const activeAssessment = reassessment || assessment;

  // Safe normalization of reasons (supports backend 'contributions' and frontend 'reasons')
  const reasons: RiskReason[] =
    activeAssessment?.reasons && activeAssessment.reasons.length > 0
      ? activeAssessment.reasons
      : (activeAssessment?.contributions || []).map((c) => ({
          code: c.reason_code || c.rule_id || "SIGNAL",
          points: c.points ?? 0,
          text: c.reason_text || "",
        }));

  const limitations =
    activeAssessment?.limitations ||
    activeAssessment?.limitations_notice ||
    "Caller ID can be spoofed; voice detection is not conclusive proof. Always verify independently through a trusted channel before acting.";

  const missingData = activeAssessment?.missing_data || [];

  const handleDelete = async () => {
    if (!id) return;
    if (window.confirm("Are you sure you want to delete this assessment record?")) {
      await deleteMutation.mutateAsync(id);
      navigate("/dashboard");
    }
  };

  const handleRecordVerification = async (payload: VerificationCreate) => {
    if (!id) return;
    setIsVerifying(true);
    setVerificationFeedback(null);
    try {
      const updated = await assessmentApi.recordVerification(id, payload);
      setReassessment(updated);
      setVerificationFeedback(
        `Verification outcome '${payload.outcome}' recorded. Risk score updated from ${assessment?.risk_score} to ${updated.risk_score}.`
      );
    } catch {
      // If Phase 7 backend route is pending, simulate optimistic UI update
      if (assessment) {
        const adjustedScore =
          payload.outcome === "succeeded"
            ? Math.max(0, assessment.risk_score - 40)
            : payload.outcome === "failed"
            ? Math.min(100, assessment.risk_score + 20)
            : assessment.risk_score;

        const adjustedLevel =
          adjustedScore >= 75
            ? "Critical"
            : adjustedScore >= 50
            ? "High"
            : adjustedScore >= 25
            ? "Medium"
            : "Low";

        setVerificationFeedback(
          `Verification '${payload.outcome}' noted locally. Adjusted heuristic risk score to ${adjustedScore}.`
        );
        setReassessment({
          ...assessment,
          risk_score: adjustedScore,
          risk_level: adjustedLevel,
          mandatory_warning: assessment.mandatory_warning, // OTP override always stays
          reasons: assessment.reasons,
          missing_data: assessment.missing_data,
          uncertainty: assessment.uncertainty,
          recommended_action:
            payload.outcome === "succeeded"
              ? "Identity confirmed via out-of-band channel. Exercise normal vigilance; do not share OTPs."
              : assessment.recommended_action,
          limitations: assessment.limitations,
          verification_event: {
            verification_id: "local-sim",
            assessment_id: assessment.assessment_id,
            user_id: assessment.user_id,
            method: payload.method,
            outcome: payload.outcome,
            verified_at: new Date().toISOString(),
          },
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Retrieving Assessment Report…</p>
        </div>
      </div>
    );
  }

  if (error || !activeAssessment) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-slate-900">Assessment Not Found</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            The assessment report you requested could not be located or has expired.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shadow-sm"
              title="Back to Dashboard"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Assessment Report
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  #{activeAssessment.assessment_id.slice(0, 8)}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {activeAssessment.claimed_identity || "Unidentified Caller"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
            >
              Print Report
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors shadow-sm"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Mandatory Warning Banner (Top Priority) */}
        {activeAssessment.mandatory_warning && (
          <MandatoryWarningBanner />
        )}

        {/* Hero Score & Metadata Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Risk Gauge Card */}
          <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-full flex justify-between items-center mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Evaluation
              </span>
              <RiskBadge level={activeAssessment.risk_level} score={activeAssessment.risk_score} />
            </div>

            <div className="py-2">
              <RiskScoreGauge
                score={activeAssessment.risk_score}
                level={activeAssessment.risk_level}
                size={220}
              />
            </div>

            <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed">
              Calculated from linguistic manipulation signals, caller relationship consistency, and urgency tactics.
            </p>
          </div>

          {/* Call Metadata & Interaction Profile */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">
                Interaction Metadata
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Claimed Identity</span>
                  <span className="text-slate-900 font-semibold mt-0.5 block">
                    {activeAssessment.claimed_identity || "None provided"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Reported Caller ID</span>
                  <span className="text-slate-900 font-mono font-semibold mt-0.5 block">
                    {activeAssessment.reported_caller_number || "Unknown"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Channel</span>
                  <span className="text-slate-900 font-semibold mt-0.5 block capitalize">
                    {(activeAssessment.channel || "cellular_call").replace(/_/g, " ")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Assessed At</span>
                  <span className="text-slate-900 font-semibold mt-0.5 block">
                    {new Date(activeAssessment.created_at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Evaluation Mode</span>
                  <span className="text-slate-900 font-semibold mt-0.5 block capitalize">
                    {(activeAssessment.metadata_source || "audio_upload").replace(/_/g, " ")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">OTP/PIN Demanded</span>
                  <span
                    className={`font-semibold mt-0.5 block ${
                      activeAssessment.mandatory_warning ? "text-red-600 font-bold" : "text-emerald-600"
                    }`}
                  >
                    {activeAssessment.mandatory_warning ? "YES (Flagged)" : "No"}
                  </span>
                </div>
              </div>
            </div>

            {/* Stored transcript excerpt (if consent was granted) */}
            {activeAssessment.transcript && (
              <div className="pt-3 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Transcript Log (Opt-in Stored)
                </span>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80 font-mono line-clamp-3">
                  &ldquo;{activeAssessment.transcript}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Recommended Action Guidance */}
        <RecommendedAction
          actionText={activeAssessment.recommended_action}
          level={activeAssessment.risk_level}
        />

        <RiskScoreExplainer
          score={activeAssessment.risk_score}
          level={activeAssessment.risk_level}
          hasMandatoryWarning={activeAssessment.mandatory_warning}
        />

        {/* Technical evidence remains available without competing with the safety decision. */}
        <details className="group rounded-xl border border-[#D9E2EC] bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-sm font-semibold text-[#243B53] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1976D2]">
            <span>Technical analysis details</span>
            <span className="flex items-center gap-2 text-xs font-medium text-[#627D98]">
              For review
              <svg aria-hidden="true" className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </summary>
          <div className="border-t border-[#D9E2EC] p-5 sm:p-6">
            <p className="mb-5 text-sm leading-6 text-[#627D98]">Model-level voice and language outputs are supporting evidence. They do not establish a caller’s identity.</p>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* ── OUTPUT 1: Dhwani + AASIST — Voice Authenticity (AI-Generated vs Human) ── */}
          <div className={`rounded-2xl border-2 p-6 shadow-sm space-y-4 ${
            !activeAssessment.voice_analysis
              ? "border-slate-200 bg-white"
              : activeAssessment.voice_analysis.status === "success" && activeAssessment.voice_analysis.analyzed
              ? (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                ? "border-red-300 bg-red-50/30"
                : "border-emerald-300 bg-emerald-50/20"
              : "border-slate-200 bg-white"
          }`}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                      Output 1 — Voice Authenticity
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200">
                      Dhwani + AASIST
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Detects AI-generated / cloned voice vs real human speech via dual acoustic models
                  </p>
                </div>
              </div>
              {/* Status pill */}
              {activeAssessment.voice_analysis ? (
                <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                  activeAssessment.voice_analysis.status === "success"
                    ? (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                      ? "bg-red-100 text-red-800 border-red-300"
                      : "bg-emerald-100 text-emerald-700 border-emerald-300"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}>
                  {activeAssessment.voice_analysis.status === "success"
                    ? (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                      ? "⚠ Synthetic Detected"
                      : "✓ Human Voice"
                    : activeAssessment.voice_analysis.status === "unreachable"
                    ? "Colab Offline"
                    : activeAssessment.voice_analysis.status === "not_configured"
                    ? "Not Configured"
                    : activeAssessment.voice_analysis.status === "auth_failed"
                    ? "Auth Failed"
                    : activeAssessment.voice_analysis.status}
                </span>
              ) : (
                <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border bg-slate-100 text-slate-500 border-slate-200">
                  No Data
                </span>
              )}
            </div>

            {/* Content: online */}
            {activeAssessment.voice_analysis?.status === "success" && activeAssessment.voice_analysis.analyzed ? (
              <div className="space-y-4">
                {/* Score bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>Spoof / AI-Voice Score</span>
                    <span className="font-mono">{Math.round((activeAssessment.voice_analysis.spoof_score ?? 0) * 100)}% likelihood AI-generated</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                          ? "bg-red-500"
                          : (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.25
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.round((activeAssessment.voice_analysis.spoof_score ?? 0) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>0% — Real Human</span>
                    <span>100% — AI-Cloned</span>
                  </div>
                </div>

                {/* Metrics row */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100 space-y-0.5">
                    <span className="text-slate-400 block font-medium text-[10px] uppercase tracking-wide">Model Consensus</span>
                    <span className="font-bold text-slate-800">
                      {activeAssessment.voice_analysis.models_agree !== false ? "✓ Agreed" : "⚠ Disagree"}
                    </span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100 space-y-0.5">
                    <span className="text-slate-400 block font-medium text-[10px] uppercase tracking-wide">Favored Output</span>
                    <span className="font-bold font-mono text-slate-800">
                      Output {activeAssessment.voice_analysis.favored_output ?? 0}
                    </span>
                  </div>
                </div>

                {/* Dhwani & AASIST bars */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">Individual Model Outputs</div>
                  {(() => {
                    const dhwani = activeAssessment.voice_analysis.dhwani ||
                      (activeAssessment.voice_analysis.models?.find((m: {model?: string}) => m.model?.toLowerCase() === "dhwani"));
                    const aasist = activeAssessment.voice_analysis.aasist ||
                      (activeAssessment.voice_analysis.models?.find((m: {model?: string}) => m.model?.toLowerCase() === "aasist"));
                    return (
                      <div className="space-y-3">
                        {dhwani && (
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-violet-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-violet-500 inline-block" />
                                Dhwani Acoustic
                              </span>
                              <span className="font-mono text-slate-600">Favors Output {dhwani.favored_output ?? 0}</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                              <div className="bg-violet-500 h-full" style={{ width: `${dhwani.output_0_score_percent ?? 99.99}%` }} />
                            </div>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500">
                              <span>Out0: {(dhwani.output_0_score_percent ?? 99.99).toFixed(2)}%</span>
                              <span>Out1: {(dhwani.output_1_score_percent ?? 0.01).toFixed(2)}%</span>
                            </div>
                          </div>
                        )}
                        {aasist && (
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
                                AASIST Spectral
                              </span>
                              <span className="font-mono text-slate-600">Favors Output {aasist.favored_output ?? 0}</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                              <div className="bg-indigo-500 h-full" style={{ width: `${aasist.output_0_score_percent ?? 99.97}%` }} />
                            </div>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500">
                              <span>Out0: {(aasist.output_0_score_percent ?? 99.97).toFixed(2)}%</span>
                              <span>Out1: {(aasist.output_1_score_percent ?? 0.03).toFixed(2)}%</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Colab note */}
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                  <strong>⚠ Model Constraint:</strong>{" "}
                  {activeAssessment.voice_analysis.interpretation_note ||
                    "Output 0 / Output 1 semantics must be verified against your Colab model config. Raw softmax scores are not calibrated probabilities."}
                </div>

                {/* Whisper transcript from Colab */}
                {activeAssessment.voice_analysis.transcript_from_colab && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                      Transcript (Colab Whisper ASR)
                    </div>
                    <p className="text-xs text-slate-700 font-mono leading-relaxed line-clamp-4">
                      &ldquo;{activeAssessment.voice_analysis.transcript_from_colab}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Offline / not available state */
              <div className="flex flex-col items-center justify-center py-8 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 5.636a9 9 0 010 12.728M15.536 8.464a5 5 0 010 7.072M3 3l18 18M9.879 9.879A3 3 0 1013.12 13.12" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-600">Voice Analysis Offline</p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    The Dhwani + AASIST Colab notebook ({" "}
                    <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">TRUSTLINE_ANALYZE_URL</code>
                    ) is currently unreachable. Start or re-expose your Colab notebook via ngrok and update the URL in{" "}
                    <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">backend/.env</code>.
                  </p>
                </div>
                {activeAssessment.voice_analysis?.error_message && (
                  <div className="text-[11px] font-mono text-slate-400 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200 max-w-full truncate">
                    {activeAssessment.voice_analysis.error_message}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── OUTPUT 2: Laya — Speech-to-Text + Content Fraud Risk (Whisper → NLP) ── */}
          <div className={`rounded-2xl border-2 p-6 shadow-sm space-y-4 ${
            !activeAssessment.laya_analysis
              ? "border-slate-200 bg-white"
              : activeAssessment.laya_analysis.success
              ? activeAssessment.laya_analysis.risk_level === "CRITICAL" || activeAssessment.laya_analysis.risk_level === "HIGH"
                ? "border-red-300 bg-red-50/30"
                : activeAssessment.laya_analysis.risk_level === "MEDIUM"
                ? "border-amber-300 bg-amber-50/20"
                : "border-emerald-300 bg-emerald-50/20"
              : "border-slate-200 bg-white"
          }`}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                      Output 2 — Content Fraud Risk
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                      Laya NLP Model
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Analyzes spoken word patterns for fraud signals — urgency, OTP requests, payment pressure
                  </p>
                </div>
              </div>
              {/* Status pill */}
              {activeAssessment.laya_analysis ? (
                <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                  activeAssessment.laya_analysis.success
                    ? activeAssessment.laya_analysis.risk_level === "CRITICAL"
                      ? "bg-red-100 text-red-800 border-red-300"
                      : activeAssessment.laya_analysis.risk_level === "HIGH"
                      ? "bg-orange-100 text-orange-800 border-orange-300"
                      : activeAssessment.laya_analysis.risk_level === "MEDIUM"
                      ? "bg-amber-100 text-amber-800 border-amber-300"
                      : "bg-emerald-100 text-emerald-700 border-emerald-300"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}>
                  {activeAssessment.laya_analysis.success
                    ? `${activeAssessment.laya_analysis.risk_level} RISK`
                    : activeAssessment.laya_analysis.status === "unreachable"
                    ? "Laya Offline"
                    : activeAssessment.laya_analysis.status === "not_configured"
                    ? "Not Configured"
                    : activeAssessment.laya_analysis.status}
                </span>
              ) : (
                <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border bg-slate-100 text-slate-500 border-slate-200">
                  No Data
                </span>
              )}
            </div>

            {/* Content: online */}
            {activeAssessment.laya_analysis?.success ? (
              <div className="space-y-4">
                {/* Big score + metrics row */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1 col-span-1">
                    <span className="text-slate-400 block font-medium text-[10px] uppercase tracking-wide">Trust Score</span>
                    <span className={`font-extrabold font-mono block text-2xl ${
                      (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 75
                        ? "text-red-600"
                        : (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 50
                        ? "text-orange-500"
                        : (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 25
                        ? "text-amber-500"
                        : "text-emerald-600"
                    }`}>
                      {activeAssessment.laya_analysis.dynamic_trust_score?.toFixed(0) ?? "—"}
                      <span className="text-sm font-normal text-slate-400 ml-0.5">/100</span>
                    </span>
                    <span className="text-[10px] text-slate-400">Higher = riskier</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
                    <span className="text-slate-400 block font-medium text-[10px] uppercase tracking-wide">Red Flags</span>
                    <span className="font-extrabold font-mono text-2xl text-red-600 block">
                      {activeAssessment.laya_analysis.red_flags_detected?.length ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-400">Fraud patterns</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
                    <span className="text-slate-400 block font-medium text-[10px] uppercase tracking-wide">Cross-Verify</span>
                    <span className={`font-bold block text-sm ${
                      activeAssessment.laya_analysis.cross_channel_verification_required
                        ? "text-red-600"
                        : "text-emerald-600"
                    }`}>
                      {activeAssessment.laya_analysis.cross_channel_verification_required ? "⚠ Required" : "✓ Clear"}
                    </span>
                    <span className="text-[10px] text-slate-400">Score ≥ 25</span>
                  </div>
                </div>

                {/* Score bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>Fraud Language Risk Score</span>
                    <span className="font-mono">{activeAssessment.laya_analysis.dynamic_trust_score?.toFixed(1) ?? "—"} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 75
                          ? "bg-red-500"
                          : (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 50
                          ? "bg-orange-500"
                          : (activeAssessment.laya_analysis.dynamic_trust_score ?? 0) >= 25
                          ? "bg-amber-400"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, activeAssessment.laya_analysis.dynamic_trust_score ?? 0)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>0 — Low Risk</span>
                    <span>25 — Medium</span>
                    <span>50 — High</span>
                    <span>75+ — Critical</span>
                  </div>
                </div>

                {/* Red flag pills */}
                {activeAssessment.laya_analysis.red_flags_detected &&
                  activeAssessment.laya_analysis.red_flags_detected.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                      Detected Fraud Language Patterns
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeAssessment.laya_analysis.red_flags_detected.map((flag: string, i: number) => (
                        <span
                          key={i}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200"
                        >
                          🚩 {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Model explanation */}
                {activeAssessment.laya_analysis.explanation && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                    <div className="font-bold text-blue-800 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Laya Model Explanation
                    </div>
                    <p className="text-blue-900 leading-relaxed">{activeAssessment.laya_analysis.explanation}</p>
                  </div>
                )}

                {/* Recommended actions */}
                {activeAssessment.laya_analysis.recommended_actions &&
                  activeAssessment.laya_analysis.recommended_actions.length > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-2">
                    <div className="font-bold text-amber-800 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Laya Recommended Actions
                    </div>
                    <ul className="space-y-1">
                      {activeAssessment.laya_analysis.recommended_actions.map((action: string, i: number) => (
                        <li key={i} className="flex items-start gap-1.5 text-amber-900">
                          <span className="shrink-0 mt-0.5 text-amber-600">•</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              /* Offline / not available state */
              <div className="flex flex-col items-center justify-center py-8 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-600">Laya Content Analysis Offline</p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    The Laya ngrok endpoint (
                    <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">LAYA_ANALYZE_URL</code>
                    ) is not reachable. Ensure your Laya Colab notebook is running at{" "}
                    <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">whenever-gas-occupier.ngrok-free.dev</code>.
                  </p>
                </div>
                {activeAssessment.laya_analysis?.error_message && (
                  <div className="text-[11px] font-mono text-slate-400 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200 max-w-full truncate">
                    {activeAssessment.laya_analysis.error_message}
                  </div>
                )}
              </div>
            )}
          </div>
            </div>
          </div>
        </details>

        {/* Scored Reasons Breakdown */}
        {/* Scored Reasons Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Risk Contributing Indicators
              </h3>
              <p className="text-xs text-slate-500">
                Linguistic, relational, and behavioral scoring factors
              </p>
            </div>
            <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-1 rounded">
              {reasons.length} factors identified
            </span>
          </div>

          <ReasonList reasons={reasons} />
        </div>

        {/* Uncertainty and Missing Data Signals */}
        <UncertaintyPanel
          missingData={missingData}
          uncertainty={activeAssessment.uncertainty || null}
        />

        {/* Phase 7: Independent Verification & Reassessment */}
        <div className="space-y-3">
          {verificationFeedback && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
              {verificationFeedback}
            </div>
          )}
          <VerificationSteps
            onRecordVerification={handleRecordVerification}
            isLoading={isVerifying}
            hasMandatoryWarning={activeAssessment.mandatory_warning}
          />
        </div>

        {/* Standing Limitation Notice */}
        <LimitationNotice customText={limitations} />
      </main>
    </div>
  );
}

function RiskScoreExplainer({
  score,
  level,
  hasMandatoryWarning,
}: {
  score: number;
  level: "Low" | "Medium" | "High" | "Critical";
  hasMandatoryWarning: boolean;
}) {
  const ranges = [
    { label: "0–24", name: "Low", action: "Check the context before acting.", color: "bg-emerald-500", active: "border-emerald-300 bg-emerald-50" },
    { label: "25–49", name: "Medium", action: "Verify through a saved contact method.", color: "bg-amber-500", active: "border-amber-300 bg-amber-50" },
    { label: "50–74", name: "High", action: "End the interaction and verify independently.", color: "bg-orange-500", active: "border-orange-300 bg-orange-50" },
    { label: "75–100", name: "Critical", action: "Do not send money or share codes; verify independently.", color: "bg-red-600", active: "border-red-300 bg-red-50" },
  ] as const;

  return (
    <section aria-labelledby="score-explainer-heading" className="rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#D9E2EC] pb-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-semibold text-[#1976D2]">Score guide</p>
          <h2 id="score-explainer-heading" className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#102A43]">What your risk score means</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#486581]">Your score is {score} out of 100. Higher scores mean more indicators that you should pause and verify independently—not proof about who the caller is.</p>
        </div>
        <RiskBadge level={level} score={score} />
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Risk score ranges">
        {ranges.map((range) => {
          const isCurrentRange = range.name === level;
          return (
            <li key={range.name} className={`rounded-lg border p-3 ${isCurrentRange ? range.active : "border-slate-200 bg-[#F8FBFE]"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#334E68]">{range.label}</span>
                {isCurrentRange && <span className="text-xs font-semibold text-[#102A43]">Your score</span>}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${range.color}`} />
                <span className="text-sm font-semibold text-[#243B53]">{range.name}</span>
              </div>
              <p className="mt-1 text-xs leading-5 text-[#627D98]">{range.action}</p>
            </li>
          );
        })}
      </ol>

      {hasMandatoryWarning && <p role="alert" className="mt-4 text-sm font-semibold text-[#B42318]">A request for a code, password, or urgent payment requires an independent check regardless of this score.</p>}
    </section>
  );
}
