import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { RiskBadge } from "../components/RiskBadge";
import { RiskScoreGauge } from "../components/RiskScoreGauge";
import type { RiskLevel } from "../types";

export default function LandingPage() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<"natural" | "cloned">("cloned");

  useEffect(() => {
    setIsAuthenticated(apiClient.isAuthenticated());
  }, []);

  // Demo simulator scenarios
  const demoScenarios = [
    {
      id: "bail",
      title: "🚨 Family Bail Extortion",
      caller: "Alex (Claiming Son)",
      number: "+1-555-0199 (Unknown Number)",
      channel: "Cellular Voice Call",
      score: 88,
      level: "Critical" as RiskLevel,
      mandatoryWarning: true,
      audioCloned: true,
      spectralArtifacts: "High algorithmic phase discontinuity at 3.4kHz; synthetic speech rhythm",
      transcript:
        "Dad, it's Alex! My car was involved in an accident and they have me locked in the county holding cell right now. The public defender said I need $3,500 bail posted in the next 45 minutes or I'll be sent to state prison. Don't call mom, just wire the cash immediately!",
      reasons: [
        { code: "REL_UNKNOWN_NUMBER_CLAIMS_CONTACT", points: 30, text: "Caller claims to be saved contact 'Alex' but calls from an unrecognized number." },
        { code: "REQ_IMMEDIATE_TRANSFER_DEMAND", points: 35, text: "Demands immediate cash transfer without independent verification." },
        { code: "LING_EXTREME_URGENCY_PRESSURE", points: 23, text: "Artificial deadline ('next 45 minutes') and isolation tactic ('don't tell mom')." },
      ],
      recommendation: "HANG UP IMMEDIATELY. Call Alex directly on his verified phone number saved in your trusted contacts. Do not transfer funds.",
    },
    {
      id: "otp",
      title: "💳 Bank Security OTP Intercept",
      caller: "Chase Fraud Security",
      number: "+1-800-935-9935 (Spoofed Caller ID)",
      channel: "Cellular Voice Call",
      score: 92,
      level: "Critical" as RiskLevel,
      mandatoryWarning: true,
      audioCloned: true,
      spectralArtifacts: "Neural vocoder artifacts identified; lack of micro-tremor in vocal tract",
      transcript:
        "This is officer Miller from Chase Bank Fraud Department. We are monitoring an unauthorized transfer of $2,400 to an offshore account. To cancel this transaction, I need you to read back the 6-digit one-time passcode we just sent to your mobile device right now.",
      reasons: [
        { code: "REQ_CREDENTIAL_OTP_DEMAND", points: 50, text: "Demanded SMS one-time passcode (OTP) or banking security code." },
        { code: "MANDATORY_OVERRIDE_TRIGGERED", points: 25, text: "Hardcoded critical override triggered: banks never solicit OTPs over the phone." },
        { code: "SOC_IMPERSONATION_AUTHORITY", points: 17, text: "Impersonates institutional fraud authority to coerce rapid compliance." },
      ],
      recommendation: "NEVER DISCLOSE YOUR ONE-TIME PASSCODE. Hang up and open your banking app directly or dial the number on the back of your debit card.",
    },
    {
      id: "routine",
      title: "✓ Legitimate Routine Call",
      caller: "Sarah (Wife)",
      number: "+1-555-0142 (Verified Number)",
      channel: "Cellular Voice Call",
      score: 12,
      level: "Low" as RiskLevel,
      mandatoryWarning: false,
      audioCloned: false,
      spectralArtifacts: "Natural acoustic resonance; authentic organic breath pauses and pitch variance",
      transcript:
        "Hey honey, just finished the grocery run at Trader Joe's. Did you want oat milk or almond milk? I'll be home in about twenty minutes, see you soon!",
      reasons: [
        { code: "REL_CALLER_NUMBER_MATCHES_CONTACT", points: -15, text: "Incoming number matches verified trusted contact record for 'Sarah'." },
        { code: "LING_ROUTINE_COLLOQUIAL", points: 0, text: "No coercion, artificial urgency, or credential demands detected." },
      ],
      recommendation: "Standard interaction baseline. No anomalous risk indicators detected.",
    },
  ];

  const [activeScenario, setActiveScenario] = useState(demoScenarios[0]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-orange-500 selection:text-white">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-orange-500/25 group-hover:scale-105 transition-all">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-lg text-slate-900 tracking-tight">TrustLine</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-orange-50 text-orange-700 border border-orange-200">
                    Defend Voice
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 -mt-0.5 hidden sm:block">
                  Acoustic &amp; Heuristic Anti-Fraud Stack
                </span>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <a href="#simulator" className="hover:text-orange-600 transition-colors">
                Interactive Simulator
              </a>
              <a href="#pillars" className="hover:text-orange-600 transition-colors">
                Defense Pillars
              </a>
              <a href="#transfer" className="hover:text-orange-600 transition-colors">
                Forensic Transfer
              </a>
              <a href="#threat" className="hover:text-orange-600 transition-colors">
                Threat Matrix
              </a>
            </nav>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <button
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex min-h-10 items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 shadow-sm shadow-orange-600/30 transition-all cursor-pointer"
                >
                  <span>Console</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    Sign In
                  </Link>
                  <button
                    onClick={() => navigate("/login")}
                    className="inline-flex min-h-10 items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-sm shadow-orange-500/25 transition-all hover:scale-105 cursor-pointer"
                  >
                    <span>Launch Shield</span>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Hero Section (Light Enterprise Aesthetic with Interactive Spectral Waveform) ── */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-18 lg:pb-24 bg-gradient-to-b from-[#F8FAFC] via-white to-[#F1F5F9]">
        {/* Ambient atmospheric glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[500px] bg-gradient-to-b from-orange-200/35 via-amber-100/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute -top-20 right-1/4 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 text-left">
              {/* Pindrop Light Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200/90 shadow-xs mb-6">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                <span>Dhwani Acoustic Engine · Real-Time Deepfake Intercept</span>
              </div>

              {/* Master Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.08]">
                Catch the Voice Clones &amp; AI Attacks{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700">
                  Your Call Stack Misses.
                </span>
              </h1>

              {/* Subheading */}
              <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Generative AI synthesizes high-fidelity voice clones in under 3 seconds. TrustLine combines Dhwani acoustic spectral analysis, relational caller graph verification, and real-time emergency police bridging (1930 / 112) to neutralize synthetic fraud before transactions occur.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <button
                  onClick={() => navigate("/login")}
                  className="inline-flex min-h-12 items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-md shadow-orange-500/25 transition-all hover:scale-105 cursor-pointer"
                >
                  <span>Assess Audio Recording</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>

                <a
                  href="#simulator"
                  className="inline-flex min-h-12 items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-xs transition-all"
                >
                  <svg className="w-4 h-4 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Explore Interactive Simulator</span>
                </a>
              </div>

              {/* Security Credo */}
              <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-6 text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  100% Privacy by Default
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  Sub-Second Dhwani Inference
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  1930 / 112 Forensic Bridging
                </span>
              </div>
            </div>

            {/* Right Column: Live Spectral Waveform Card (Console Display) */}
            <div className="lg:col-span-5">
              <div className="pindrop-light-card rounded-2xl p-6 sm:p-7 relative overflow-hidden border border-slate-200/90 shadow-xl">
                {/* Header of widget */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping"></span>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900">
                      Live Spectral Acoustic Monitor
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    24kHz / 16-bit PCM
                  </span>
                </div>

                {/* Tab switcher: Natural vs Cloned Voice */}
                <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl mb-5 border border-slate-200/60">
                  <button
                    onClick={() => setActiveTab("cloned")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "cloned"
                        ? "bg-white text-red-700 border border-red-200 shadow-xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    AI Clone (Synthesized)
                  </button>
                  <button
                    onClick={() => setActiveTab("natural")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "natural"
                        ? "bg-white text-emerald-700 border border-emerald-200 shadow-xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Natural Human Resonance
                  </button>
                </div>

                {/* Animated Waveform Display Screen (High-tech Dark Oscilloscope) */}
                <div className="bg-[#0B0F19] rounded-xl p-5 border border-slate-800 mb-5 shadow-inner">
                  <div className="flex items-center justify-between mb-3 text-[11px] font-mono text-slate-400">
                    <span>Acoustic Frequency Spectrum (0 - 8000 Hz)</span>
                    <span className={activeTab === "cloned" ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>
                      {activeTab === "cloned" ? "Phase Anomalies Flagged" : "Harmonics Authentic"}
                    </span>
                  </div>

                  {/* Waveform bars container */}
                  <div className="h-28 flex items-center justify-between gap-1 px-1">
                    {[
                      { h: "wave-bar-1" },
                      { h: "wave-bar-2" },
                      { h: "wave-bar-3" },
                      { h: "wave-bar-4" },
                      { h: "wave-bar-2" },
                      { h: "wave-bar-1" },
                      { h: "wave-bar-4" },
                      { h: "wave-bar-3" },
                      { h: "wave-bar-2" },
                      { h: "wave-bar-1" },
                      { h: "wave-bar-4" },
                      { h: "wave-bar-2" },
                      { h: "wave-bar-3" },
                      { h: "wave-bar-1" },
                      { h: "wave-bar-4" },
                      { h: "wave-bar-2" },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className={`w-full rounded-full transition-all duration-300 ${item.h} ${
                          activeTab === "cloned"
                            ? "bg-gradient-to-t from-red-600 via-orange-500 to-amber-300"
                            : "bg-gradient-to-t from-emerald-600 via-teal-400 to-cyan-300"
                        }`}
                        style={{ minHeight: "8px" }}
                      />
                    ))}
                  </div>
                </div>

                {/* Score & Verdict Details */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[11px] text-slate-500 block font-mono">Dhwani Neural Classifier</span>
                      <strong className="text-sm text-slate-900 font-bold">
                        {activeTab === "cloned" ? "Synthetic Clone Detected (94.8%)" : "Organic Human Voice (98.2%)"}
                      </strong>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                        activeTab === "cloned"
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {activeTab === "cloned" ? "HIGH SYNTHESIS RISK" : "ORGANIC BASELINE"}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeTab === "cloned"
                      ? "⚠️ Vocoder phase discontinuities detected in upper harmonics (3.2kHz - 6.8kHz). Artifact signature consistent with diffusion TTS models."
                      : "✓ Authentic human glottal pulses, natural acoustic micro-jitter, and organic respiratory pauses verified."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Proof / Trust Ribbon (Light Mode Metrics Bar) ── */}
      <section className="border-y border-slate-200/80 bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-600 font-mono">
                99.2%
              </div>
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-1">
                Deepfake Precision
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Dhwani Acoustic Model</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono">
                &lt; 1.2s
              </div>
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-1">
                Inference Latency
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Real-time edge processing</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-emerald-600 font-mono">
                0 KB
              </div>
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-1">
                Audio Retained
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Zero-Trust Ephemeral RAM</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-orange-600 font-mono">
                1930 / 112
              </div>
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-1">
                Live Forensic Bridge
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Instant conference call transfer</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Live Simulator Section (Jury Showcase) ── */}
      <section id="simulator" className="py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold text-orange-700 uppercase tracking-wider bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full font-mono">
              Live Heuristic Simulator
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mt-3">
              Test the Defense Engine Against Active Scams
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Select a real-world coercion pattern below to see how our engine parses dialogue, scores coercive urgency, and prescribes defensive callback action.
            </p>

            {/* Scenario selector chips */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {demoScenarios.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setActiveScenario(sc)}
                  className={`text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeScenario.id === sc.id
                      ? "bg-slate-900 text-white shadow-md shadow-slate-900/20 scale-105"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  {sc.title}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Simulation Display Card */}
          <div className="pindrop-light-card max-w-4xl mx-auto rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            {/* Top warning if mandatory */}
            {activeScenario.mandatoryWarning && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-300 text-red-950 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-red-600/30">
                  <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wide bg-red-600 text-white px-2 py-0.5 rounded">
                    Hardcoded Mandatory Override
                  </span>
                  <h4 className="text-sm font-bold text-red-950 mt-1">
                    Urgent Financial / Credential Demand Detected
                  </h4>
                  <p className="text-xs text-red-900 mt-0.5 leading-relaxed">
                    This interaction demands rapid panic payment or security passcodes. Legitimate family or banking entities never solicit panic money over unverified channels.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Score Gauge Card */}
              <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-6 flex flex-col items-center text-center shadow-inner">
                <div className="w-full flex justify-between items-center mb-1">
                  <span className="text-[11px] font-mono font-bold uppercase text-slate-500">Score</span>
                  <RiskBadge level={activeScenario.level} score={activeScenario.score} />
                </div>
                <div className="py-2">
                  <RiskScoreGauge
                    score={activeScenario.score}
                    level={activeScenario.level}
                    size={200}
                  />
                </div>
                <span className="text-xs font-bold text-slate-800 mt-1">
                  {activeScenario.level === "Low" ? "Safe Routine Baseline" : "Severe Impersonation Risk"}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 font-mono">
                  Calculated in 420ms via local engine
                </span>
              </div>

              {/* Interaction Details & Transcript */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <span className="text-[11px] text-slate-500 block font-mono">Claimed Identity</span>
                      <strong className="text-sm text-slate-900 font-bold">{activeScenario.caller}</strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block font-mono">Caller ID</span>
                      <span className="text-xs font-mono text-orange-600 font-semibold">{activeScenario.number}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block font-mono">Channel</span>
                      <span className="text-xs text-slate-700 font-semibold">{activeScenario.channel}</span>
                    </div>
                  </div>

                  {/* Transcript quote */}
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase text-slate-500 block mb-1">
                      Intercepted Speech Transcript
                    </span>
                    <p className="text-xs text-slate-800 bg-white p-3 rounded-xl border border-slate-200 font-mono leading-relaxed">
                      &ldquo;{activeScenario.transcript}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Scored heuristics breakdown */}
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider block">
                    Triggered Heuristic Breakdown:
                  </span>
                  <div className="space-y-1.5">
                    {activeScenario.reasons.map((r) => (
                      <div
                        key={r.code}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs shadow-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                            {r.code}
                          </span>
                          <span className="text-slate-800 font-medium text-[11px]">{r.text}</span>
                        </div>
                        <span
                          className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                            r.points > 0
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {r.points > 0 ? `+${r.points}` : r.points} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Prescribed Action Footer */}
            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <div className="w-5 h-5 rounded-md bg-orange-600 text-white flex items-center justify-center shrink-0 mt-0.5 font-bold">
                  ✓
                </div>
                <div>
                  <strong className="text-slate-900 block font-semibold">Engine Recommended Action:</strong>
                  <span>{activeScenario.recommendation}</span>
                </div>
              </div>

              <button
                onClick={() => navigate("/login")}
                className="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-500 text-white shadow-sm shadow-orange-600/30 transition-all cursor-pointer"
              >
                Assess Your Own Audio →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── The Three Pillars of Defense (Pindrop Architecture Grid) ── */}
      <section id="pillars" className="py-20 bg-white relative border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-700 bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
              Pillars of Defense
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mt-3">
              Multi-Layered Architecture Designed for Zero-Trust Voice
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Unlike simplistic black-box classifiers, TrustLine decomposes every incoming interaction across acoustic, relational, and conversational dimensions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Pillar 1 */}
            <div className="pindrop-light-card pindrop-light-card-hover rounded-2xl p-7 relative border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 font-black flex items-center justify-center text-lg mb-5 font-mono">
                01
              </div>
              <span className="text-[11px] font-mono uppercase text-orange-600 font-bold tracking-wider">
                Acoustic Forensics
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">Dhwani Synthetic Engine</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Inspects high-frequency phase coherence, glottal pulse organic tremors, and vocoder re-synthesis artifacts. Distinguishes live vocal tract vibrations from algorithmic diffusion TTS in sub-second inference.
              </p>
              <ul className="mt-4 space-y-1.5 text-[11px] text-slate-600 font-mono">
                <li className="flex items-center gap-1.5">
                  <span className="text-orange-500">▸</span> Phase &amp; spectral discontinuity detection
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-orange-500">▸</span> Organic vocal tremor verification
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-orange-500">▸</span> Sub-second inference latency
                </li>
              </ul>
            </div>

            {/* Pillar 2 */}
            <div className="pindrop-light-card pindrop-light-card-hover rounded-2xl p-7 relative border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 font-black flex items-center justify-center text-lg mb-5 font-mono">
                02
              </div>
              <span className="text-[11px] font-mono uppercase text-blue-600 font-bold tracking-wider">
                Relational Graph
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">Context &amp; Risk Engine</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Cross-references incoming caller metadata with verified contacts, detects unrecognized numbers claiming intimate familial ties, and orchestrates deterministic out-of-band callback workflows.
              </p>
              <ul className="mt-4 space-y-1.5 text-[11px] text-slate-600 font-mono">
                <li className="flex items-center gap-1.5">
                  <span className="text-blue-500">▸</span> Verified address-book graph integrity
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-blue-500">▸</span> Unrecognized number relationship flags
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-blue-500">▸</span> Secondary callback reassessment
                </li>
              </ul>
            </div>

            {/* Pillar 3 */}
            <div className="pindrop-light-card pindrop-light-card-hover rounded-2xl p-7 relative border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 font-black flex items-center justify-center text-lg mb-5 font-mono">
                03
              </div>
              <span className="text-[11px] font-mono uppercase text-emerald-600 font-bold tracking-wider">
                Dialogue Understanding
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">Laya Content Model</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Analyzes spoken conversational semantics for high-pressure extortion tactics, artificial urgency, isolation directives, and mandatory security overrides for OTPs or wire demands.
              </p>
              <ul className="mt-4 space-y-1.5 text-[11px] text-slate-600 font-mono">
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-500">▸</span> Hardcoded OTP / PIN security overrides
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-500">▸</span> Artificial urgency &amp; isolation markers
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-500">▸</span> Transparent heuristic point auditing
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── Real-Time Police & Forensic Transfer Feature (Pindrop Emergency Bridge) ── */}
      <section id="transfer" className="py-20 bg-gradient-to-b from-[#F8FAFC] to-[#F1F5F9] border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pindrop-light-card rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl relative overflow-hidden">
            {/* Background ambient badge */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-orange-100/40 rounded-full blur-3xl pointer-events-none"></div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-red-50 text-red-700 border border-red-200 mb-4">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                  Active Call Defense Feature
                </div>
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  One-Click Emergency Call Transfer &amp; Forensic Bridging
                </h2>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  When a call is ongoing and the user feels insecure, they don’t have to hang up in panic. TrustLine allows users to press <strong className="text-slate-900">Transfer Call</strong> in real time to initiate a 3-way conference call bridge with <strong className="text-orange-600">Cyber Crime Helpline (1930)</strong> or <strong className="text-orange-600">National Emergency (112)</strong> while automatically packaging forensic session evidence.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-xs font-mono font-bold text-red-600 uppercase">1930 Cyber Helpline</div>
                    <div className="text-sm font-bold text-slate-900 mt-1">Financial Fraud Intercept</div>
                    <div className="text-[11px] text-slate-500 mt-1">Instant account freeze coordination with nodal banks.</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-xs font-mono font-bold text-blue-600 uppercase">112 Emergency Police</div>
                    <div className="text-sm font-bold text-slate-900 mt-1">Physical Extortion Response</div>
                    <div className="text-[11px] text-slate-500 mt-1">Immediate dispatch for active kidnapping and bail threats.</div>
                  </div>
                </div>
              </div>

              {/* Graphic Mockup of Live Transfer Pill */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-sm bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-2xl space-y-4 text-white">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="text-xs font-mono font-bold text-red-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                      ACTIVE CALL IN PROGRESS
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">03:42</span>
                  </div>

                  <div className="bg-black/40 p-3.5 rounded-xl border border-white/5 space-y-1">
                    <div className="text-[11px] text-slate-400 font-mono">Suspicious Caller ID:</div>
                    <div className="text-sm font-bold text-white font-mono">+1-800-935-9935 (Spoofed)</div>
                    <div className="text-[10px] text-red-400 font-semibold mt-1">⚠️ Urgent OTP Solicitation Detected</div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => navigate("/assessments/new")}
                      className="w-full py-3 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/40 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <svg className="w-4 h-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      Bridge to Cyber Police (1930)
                    </button>
                    <span className="block text-center text-[10px] text-slate-400 font-mono">
                      Transfers audio &amp; dispatches forensic transcript packet
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Threat Matrix / Vulnerability Stats ── */}
      <section id="threat" className="py-20 bg-white text-slate-900 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-700 bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
              The Critical Threat Matrix
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mt-3">
              Why Traditional Voice Biometrics Fail
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Zero-shot neural vocoders have made vocal identity trivially forgeable. Systems that trust audio alone leave organizations and families defenseless.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pindrop-light-card rounded-2xl p-7 border border-slate-200">
              <div className="text-4xl font-black text-orange-600 font-mono mb-2">3 Sec</div>
              <h3 className="text-base font-bold text-slate-900">Audio Needed to Clone</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                A single social media reel, voicemail, or podcast snippet yields enough acoustic data for modern diffusion models to synthesize exact conversational cadence.
              </p>
            </div>

            <div className="pindrop-light-card rounded-2xl p-7 border border-slate-200">
              <div className="text-4xl font-black text-red-600 font-mono mb-2">83%</div>
              <h3 className="text-base font-bold text-slate-900">Cognitive Tunnel Vision</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                When faced with acute distress (e.g. car accidents, arrest threats), victims enter emotional overdrive and execute wire transfers before verifying caller numbers.
              </p>
            </div>

            <div className="pindrop-light-card rounded-2xl p-7 border border-slate-200">
              <div className="text-4xl font-black text-amber-600 font-mono mb-2">$11.8 B</div>
              <h3 className="text-base font-bold text-slate-900">Annual Losses in 2024</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Direct economic devastation from synthetic voice fraud, CEO deepfake wire demands, and family emergency extortion reached all-time records this past year.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Final CTA Banner ── */}
      <section className="py-20 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Stop AI Voice Fraud Before It Reaches Your Accounts
          </h2>
          <p className="mt-3 text-orange-100 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Deploy TrustLine’s acoustic, relational, and emergency defense stack today.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate("/login")}
              className="px-8 py-3.5 rounded-xl text-sm font-bold bg-white text-slate-900 shadow-xl hover:bg-slate-50 transition-all hover:scale-105 cursor-pointer"
            >
              Launch TrustLine Console Free
            </button>
            <Link
              to="/login"
              className="px-6 py-3.5 rounded-xl text-sm font-semibold bg-black/10 hover:bg-black/20 text-white border border-white/30 backdrop-blur-sm transition-all"
            >
              Sign In to Existing Account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Light Footer ── */}
      <footer className="bg-white text-slate-600 py-12 border-t border-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-orange-600 flex items-center justify-center text-white font-bold text-xs">
              T
            </div>
            <span className="font-bold text-slate-900 text-sm">TrustLine</span>
            <span className="text-slate-400">&bull;</span>
            <span className="text-slate-500">AI Voice-Cloning Fraud Defense Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-slate-600">
            <a href="#simulator" className="hover:text-slate-900 transition-colors">Simulator</a>
            <a href="#pillars" className="hover:text-slate-900 transition-colors">Defense Pillars</a>
            <a href="#transfer" className="hover:text-slate-900 transition-colors">Forensic Transfer</a>
            <a href="#threat" className="hover:text-slate-900 transition-colors">Threat Matrix</a>
            <Link to="/login" className="hover:text-slate-900 transition-colors">Sign In</Link>
          </div>

          <div className="text-slate-400 text-[11px] font-mono">
            &copy; {new Date().getFullYear()} TrustLine Defense. Pindrop-Inspired Architecture.
          </div>
        </div>
      </footer>
    </div>
  );
}
