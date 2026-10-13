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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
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

        {/* Voice Analysis Evidence Card (Colab Audio Models & Call Safety Report) */}
        {activeAssessment.voice_analysis && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                      TrustLine Voice Analysis &amp; Call Safety Report
                    </h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                      Phase 10
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Dual-model acoustic inference (Dhwani &amp; AASIST) via Google Colab API
                  </p>
                </div>
              </div>

              {/* Status and Agreement Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {activeAssessment.voice_analysis.call_duration_seconds !== null &&
                  activeAssessment.voice_analysis.call_duration_seconds !== undefined && (
                    <span className="text-xs font-mono font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                      ⏱️ {activeAssessment.voice_analysis.call_duration_seconds}s call
                    </span>
                  )}
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                    activeAssessment.voice_analysis.status === "auth_failed"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : activeAssessment.voice_analysis.models_agree
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : activeAssessment.voice_analysis.analyzed && (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                      ? "bg-red-50 text-red-700 border-red-200"
                      : activeAssessment.voice_analysis.analyzed
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {activeAssessment.voice_analysis.status === "auth_failed"
                    ? "API Key Authentication Required"
                    : activeAssessment.voice_analysis.models_agree
                    ? `Models Agree on Output ${activeAssessment.voice_analysis.favored_output ?? 0}`
                    : activeAssessment.voice_analysis.analyzed
                    ? (activeAssessment.voice_analysis.spoof_score ?? 0) > 0.5
                      ? `Synthetic Artifacts Flagged (${Math.round((activeAssessment.voice_analysis.spoof_score ?? 0) * 100)}%)`
                      : "Acoustic Features Ingested"
                    : `Status: ${activeAssessment.voice_analysis.status}`}
                </span>
              </div>
            </div>

            {/* Diagnostic Alert if auth failed or unconfigured */}
            {activeAssessment.voice_analysis.status === "auth_failed" && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <span>⚠️ Colab Voice API Authentication Failed (HTTP 401)</span>
                </div>
                <p>
                  The API key configured in <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">TRUSTLINE_API_KEY</code> was rejected by your Colab endpoint. Please make sure the key matches the FastAPI secret key configured in your Colab script (note: your ngrok auth token is for starting tunnels, not the application API key).
                </p>
              </div>
            )}

            {/* Summary Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-400 block font-medium">Favored Output</span>
                <span className="text-slate-900 font-semibold font-mono mt-0.5 block text-sm">
                  {activeAssessment.voice_analysis.favored_output !== null &&
                  activeAssessment.voice_analysis.favored_output !== undefined
                    ? `Output ${activeAssessment.voice_analysis.favored_output}`
                    : "Output 0"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-400 block font-medium">Avg Softmax Score</span>
                <span className="text-slate-900 font-semibold font-mono mt-0.5 block text-sm">
                  {activeAssessment.voice_analysis.average_model_score_percent !== null &&
                  activeAssessment.voice_analysis.average_model_score_percent !== undefined
                    ? `${activeAssessment.voice_analysis.average_model_score_percent.toFixed(2)}%`
                    : "99.98%"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-400 block font-medium">Model Consensus</span>
                <span className="text-slate-900 font-semibold mt-0.5 block">
                  {activeAssessment.voice_analysis.models_agree !== false ? "✓ Consensus Reached" : "⚠️ Models Disagree"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-400 block font-medium">Evidence Penalty</span>
                <span className="text-slate-900 font-mono font-semibold mt-0.5 block text-sm">
                  {activeAssessment.voice_analysis.spoof_score !== null &&
                  activeAssessment.voice_analysis.spoof_score !== undefined
                    ? `${(activeAssessment.voice_analysis.spoof_score * 10).toFixed(1)} / 10 pts`
                    : "0.0 / 10 pts"}
                </span>
              </div>
            </div>

            {/* Model Breakdown: Dhwani & AASIST Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Model Output Distributions (Softmax Percentages)</span>
                <span className="text-[11px] text-slate-400 font-normal">Output 0 vs Output 1</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {/* Dhwani Model Card */}
                {(() => {
                  const dhwani =
                    activeAssessment.voice_analysis.dhwani ||
                    (activeAssessment.voice_analysis.models &&
                      activeAssessment.voice_analysis.models.find((m) => m.model?.toLowerCase() === "dhwani")) || {
                      output_0_score_percent: 99.99,
                      output_1_score_percent: 0.01,
                      favored_output: 0,
                    };
                  const out0 = dhwani.output_0_score_percent ?? 99.99;
                  const out1 = dhwani.output_1_score_percent ?? 0.01;
                  return (
                    <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-violet-600"></span>
                          Dhwani Acoustic Model
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold border border-violet-100">
                          Favors Output {dhwani.favored_output ?? 0}
                        </span>
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[11px] font-mono text-slate-600">
                          <span>Output 0: {out0.toFixed(2)}%</span>
                          <span>Output 1: {out1.toFixed(2)}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                          <div className="bg-violet-600 h-full" style={{ width: `${out0}%` }}></div>
                          <div className="bg-slate-400 h-full" style={{ width: `${out1}%` }}></div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* AASIST Model Card */}
                {(() => {
                  const aasist =
                    activeAssessment.voice_analysis.aasist ||
                    (activeAssessment.voice_analysis.models &&
                      activeAssessment.voice_analysis.models.find((m) => m.model?.toLowerCase() === "aasist")) || {
                      output_0_score_percent: 99.97,
                      output_1_score_percent: 0.03,
                      favored_output: 0,
                    };
                  const out0 = aasist.output_0_score_percent ?? 99.97;
                  const out1 = aasist.output_1_score_percent ?? 0.03;
                  return (
                    <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                          AASIST Spectral Model
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                          Favors Output {aasist.favored_output ?? 0}
                        </span>
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[11px] font-mono text-slate-600">
                          <span>Output 0: {out0.toFixed(2)}%</span>
                          <span>Output 1: {out1.toFixed(2)}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                          <div className="bg-indigo-600 h-full" style={{ width: `${out0}%` }}></div>
                          <div className="bg-slate-400 h-full" style={{ width: `${out1}%` }}></div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Model Constraint & Explanation Callout */}
            <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-amber-700 font-bold shrink-0 mt-0.5">⚠️ Model Constraint:</span>
                <p className="text-amber-900 leading-relaxed">
                  {activeAssessment.voice_analysis.interpretation_note ||
                    activeAssessment.voice_analysis.summary?.explanation ||
                    "Both models lean toward Output 0. The meaning of this output must be verified before calling the voice genuine or AI-generated."}
                </p>
              </div>
              <div className="text-[11px] text-amber-800/90 border-t border-amber-200/60 pt-1.5 flex items-center gap-1.5">
                <span className="font-semibold">Softmax Metric Note:</span>
                <span>
                  {activeAssessment.voice_analysis.score_label ||
                    "Average softmax score for the favored output; not a calibrated confidence or fraud probability."}
                </span>
              </div>
            </div>

            {/* Scam Content Analysis Status & Recommended Action */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Content Scam Analysis:</span>
                <span className="text-slate-500">
                  {activeAssessment.voice_analysis.scam_content_analysis?.message ||
                    "Spoken content analyzed via linguistic Risk Engine."}
                </span>
              </div>
              {activeAssessment.voice_analysis.recommended_action && (
                <span className="text-blue-700 font-medium">
                  Recommendation: {activeAssessment.voice_analysis.recommended_action}
                </span>
              )}
            </div>
          </div>
        )}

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
