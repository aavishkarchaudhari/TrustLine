import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { RiskBadge } from "../components/RiskBadge";
import { useAssessments } from "../api/assessments";
import { apiClient } from "../api/client";
import type { UserResponse, HealthStatus, ContactResponse } from "../types";

export default function DashboardPage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const navigate = useNavigate();

  const { data: assessments = [], isLoading: assessmentsLoading } = useAssessments(50, 0);

  useEffect(() => {
    Promise.all([
      apiClient.getMe().catch(() => null),
      apiClient.getHealth().catch(() => null),
      apiClient.listContacts().catch(() => []),
    ]).then(([userData, healthData, contactList]) => {
      if (!userData) {
        apiClient.clearToken();
        navigate("/login", { replace: true });
        return;
      }
      setUser(userData);
      setHealth(healthData);
      setContacts(contactList);
      setInitialLoading(false);
    });
  }, [navigate]);

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Loading TrustLine Dashboard…</p>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const totalAssessments = assessments.length;
  const criticalCount = assessments.filter(
    (a) => a.risk_level === "Critical" || a.risk_level === "High"
  ).length;
  const lowRiskCount = assessments.filter((a) => a.risk_level === "Low").length;
  const medRiskCount = assessments.filter((a) => a.risk_level === "Medium").length;

  return (
    <div className="app-shell flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Pindrop-Style Light Enterprise Hero Banner */}
        <div className="pindrop-light-card rounded-2xl p-6 sm:p-8 bg-white border border-slate-200 relative overflow-hidden shadow-sm">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-orange-50 via-amber-50/30 to-transparent pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-mono font-semibold border border-orange-200/90 mb-3">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                <span>Dhwani Acoustic Engine &amp; Laya Stack Active</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Welcome back, {user?.display_name?.split(" ")[0] || "Operator"}
              </h1>
              <p className="text-slate-600 text-sm mt-1 max-w-xl leading-relaxed">
                Acoustic waveform analysis, relational address-book consistency, and emergency forensic call bridging for active call defense.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/assessments/new"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white shadow-sm shadow-orange-500/25 transition-all hover:scale-[1.02]"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                <span>New Voice Assessment</span>
              </Link>
              <Link
                to="/contacts"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>Contacts ({contacts.length})</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#D9E2EC] shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Total Assessments
              </span>
              <span className="text-2xl font-extrabold text-slate-900 mt-1 block font-mono">
                {totalAssessments}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Logged in your account
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                High / Critical Calls
              </span>
              <span className="text-2xl font-extrabold text-red-600 mt-1 block font-mono">
                {criticalCount}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Flagged for caution
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Trusted Contacts
              </span>
              <span className="text-2xl font-extrabold text-slate-900 mt-1 block font-mono">
                {contacts.length}
              </span>
              <span className="text-[11px] text-emerald-600 font-medium mt-0.5 block">
                Verified channels
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Engine Status
              </span>
              <span className="text-base font-bold text-slate-900 mt-1 block flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${health?.status === "ok" ? "bg-emerald-500" : "bg-amber-500"}`} />
                {health?.status === "ok" ? "Operational" : "Degraded"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                DB: {health?.database || "connected"}
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
              </svg>
            </div>
          </div>
        </div>

        {/* Risk Distribution Breakdown */}
        {totalAssessments > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Risk Classification Breakdown
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {totalAssessments} Total Analyses
              </span>
            </div>

            {/* Stacked bar */}
            <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
              {lowRiskCount > 0 && (
                <div
                  style={{ width: `${(lowRiskCount / totalAssessments) * 100}%` }}
                  className="bg-emerald-500 h-full transition-all"
                  title={`Low: ${lowRiskCount}`}
                />
              )}
              {medRiskCount > 0 && (
                <div
                  style={{ width: `${(medRiskCount / totalAssessments) * 100}%` }}
                  className="bg-amber-500 h-full transition-all"
                  title={`Medium: ${medRiskCount}`}
                />
              )}
              {criticalCount > 0 && (
                <div
                  style={{ width: `${(criticalCount / totalAssessments) * 100}%` }}
                  className="bg-red-500 h-full transition-all"
                  title={`High/Critical: ${criticalCount}`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-xs pt-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span className="text-slate-600">Low Risk:</span>
                <strong className="text-slate-900">{lowRiskCount}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="text-slate-600">Medium Risk:</span>
                <strong className="text-slate-900">{medRiskCount}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                <span className="text-slate-600">High / Critical:</span>
                <strong className="text-slate-900">{criticalCount}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Recent Assessments Section */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Interaction Assessments
              </h2>
              <p className="text-xs text-slate-500">
                Fraud risk scores and verification logs
              </p>
            </div>
            <Link
              to="/assessments/new"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
            >
              <span>+ New Assessment</span>
            </Link>
          </div>

          {assessmentsLoading ? (
            <div className="py-12 flex justify-center items-center">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : assessments.length === 0 ? (
            /* Empty state */
            <div className="py-12 px-6 text-center max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center mb-4">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-900">No Assessments Yet</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                When you receive a suspicious call claiming to be family, a colleague, or an institution, submit the transcript or recording here to evaluate fraud heuristics.
              </p>
              <div className="mt-5">
                <Link
                  to="/assessments/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
                >
                  Run Your First Assessment
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-x-auto">
              {assessments.map((item) => (
                <div
                  key={item.assessment_id}
                  className="p-4 sm:p-5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </div>

                    <div>
                      <div className="flex items-center gap-2.5">
                        <h4 className="text-sm font-bold text-slate-900">
                          {item.claimed_identity || "Unidentified Caller"}
                        </h4>
                        <RiskBadge level={item.risk_level} score={item.risk_score} size="sm" />
                        {item.mandatory_warning && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                            OTP/PIN ALERT
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="font-mono">
                          {item.reported_caller_number || "Unknown number"}
                        </span>
                        <span>&bull;</span>
                        <span className="capitalize">{item.channel.replace(/_/g, " ")}</span>
                        <span>&bull;</span>
                        <span>
                          {new Date(item.created_at).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Link
                      to={`/assessments/${item.assessment_id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                    >
                      View Report
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4-Step Out-of-Band Protection Guide */}
        <div className="bg-[#102A43] rounded-2xl p-6 text-white space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
            <h3 className="text-sm font-bold tracking-wide uppercase text-blue-200">
              Protocol: Voice-Cloning Response Guide
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-1">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold flex items-center justify-center mb-2">1</span>
              <strong className="text-xs font-semibold text-white block">Beware Urgency</strong>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                Voice cloners invoke immediate catastrophe (bail, hospital, locked account) to provoke emotional reaction.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold flex items-center justify-center mb-2">2</span>
              <strong className="text-xs font-semibold text-white block">Disconnect Call</strong>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                Politely say &quot;I will call you back right away&quot; and hang up. Never stay on an unverified line.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold flex items-center justify-center mb-2">3</span>
              <strong className="text-xs font-semibold text-white block">Saved Number Callback</strong>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                Call the number previously saved in your Trusted Contacts, bypassing spoofed incoming Caller ID.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold flex items-center justify-center mb-2">4</span>
              <strong className="text-xs font-semibold text-white block">Challenge Phrase</strong>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                Use a family code word or verify an unshared memory that cannot be harvested online.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
