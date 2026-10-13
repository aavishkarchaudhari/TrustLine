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
import type { VerificationCreate, ReassessmentResponse } from "../types";

export default function AssessmentResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: assessment, isLoading, error } = useAssessment(id);
  const deleteMutation = useDeleteAssessment();

  const [reassessment, setReassessment] = useState<ReassessmentResponse | null>(null);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const activeAssessment = reassessment || assessment;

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
                    {activeAssessment.channel.replace(/_/g, " ")}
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
                    {activeAssessment.metadata_source.replace(/_/g, " ")}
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
              {activeAssessment.reasons.length} factors identified
            </span>
          </div>

          <ReasonList reasons={activeAssessment.reasons} />
        </div>

        {/* Uncertainty and Missing Data Signals */}
        <UncertaintyPanel
          missingData={activeAssessment.missing_data}
          uncertainty={activeAssessment.uncertainty}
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
        <LimitationNotice customText={activeAssessment.limitations} />
      </main>
    </div>
  );
}
