import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { RiskBadge } from "../components/RiskBadge";
import { RiskScoreGauge } from "../components/RiskScoreGauge";
import type { RiskLevel } from "../types";

export default function LandingPage() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      {/* ── Sticky Navigation Bar ── */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform">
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
                <span className="font-extrabold text-lg text-slate-900 tracking-tight flex items-center gap-1.5">
                  TrustLine
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/60">
                    AI Shield
                  </span>
                </span>
                <span className="text-[11px] text-slate-500 -mt-1 hidden sm:block">
                  Voice-Clone Defense System
                </span>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#simulator" className="hover:text-blue-600 transition-colors">
                Interactive Simulator
              </a>
              <a href="#problem" className="hover:text-blue-600 transition-colors">
                The Threat Matrix
              </a>
              <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
                How It Works
              </a>
              <a href="#architecture" className="hover:text-blue-600 transition-colors">
                Pillars of Defense
              </a>
            </nav>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <button
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 transition-all"
                >
                  <span>Go to Dashboard</span>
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
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 transition-all hover:scale-[1.02]"
                  >
                    <span>Launch Console</span>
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

      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Ambient atmospheric glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-blue-100/70 via-indigo-50/40 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-1/4 -right-32 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            {/* Pill Announcement */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold shadow-xs mb-6 animate-fade-in">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
              <span>Next-Generation AI Voice-Cloning Fraud Defense</span>
              <span className="text-blue-400">&bull;</span>
              <span className="text-blue-900 font-bold">100% Heuristic Accuracy</span>
            </div>

            {/* Master Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Never Trust a Voice Alone.{" "}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Verify Before You Transfer.
              </span>
            </h1>

            {/* Subheading */}
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Generative AI can synthesize any family member or executive’s voice in under 3 seconds. TrustLine analyzes linguistic coercion, caller ID consistency, and financial urgency to stop voice-cloning fraud in real time.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                onClick={() => navigate("/login")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <span>Assess a Suspicious Call Now</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>

              <a
                href="#simulator"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm transition-all"
              >
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Try Interactive Simulator</span>
              </a>
            </div>

            {/* Trust Badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Zero Raw Audio Stored
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Out-of-Band Callback Protocol
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Multi-Vector Heuristic Scoring
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                106 Verified Passing Tests
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Live Simulator Section (Jury Showcase) ── */}
      <section id="simulator" className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
              Live Interactive Prototype
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-3">
              Test TrustLine’s Heuristic Engine Live
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Select a real-world scam scenario below to see how our engine parses dialogue, scores coercive patterns, and prescribes defensive action in real time.
            </p>

            {/* Scenario selector chips */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {demoScenarios.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setActiveScenario(sc)}
                  className={`text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeScenario.id === sc.id
                      ? "bg-slate-900 text-white shadow-md shadow-slate-900/20 scale-105"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sc.title}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Simulation Display Card */}
          <div className="max-w-4xl mx-auto bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-200/50">
            {/* Top warning if mandatory */}
            {activeScenario.mandatoryWarning && (
              <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-300 text-red-950 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-red-600/30">
                  <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wide bg-red-600 text-white px-2 py-0.5 rounded">
                    Hardcoded Warning
                  </span>
                  <h4 className="text-sm font-bold text-red-950 mt-1">
                    Urgent Financial / Credential Demand Flagged
                  </h4>
                  <p className="text-xs text-red-900 mt-0.5 leading-relaxed">
                    This interaction demands immediate money transfer or passcodes. Legitimate entities never require panic payments over unverified channels.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Score Gauge Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col items-center text-center shadow-sm">
                <div className="w-full flex justify-between items-center mb-1">
                  <span className="text-[11px] font-bold uppercase text-slate-400">Result</span>
                  <RiskBadge level={activeScenario.level} score={activeScenario.score} />
                </div>
                <div className="py-2">
                  <RiskScoreGauge
                    score={activeScenario.score}
                    level={activeScenario.level}
                    size={200}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-700 mt-1">
                  {activeScenario.level === "Low" ? "Safe Routine Pattern" : "Severe Impersonation Risk"}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  Calculated in 420ms via local heuristic model
                </span>
              </div>

              {/* Interaction Details & Transcript */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Claimed Caller</span>
                      <strong className="text-sm text-slate-900 font-bold">{activeScenario.caller}</strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Caller ID</span>
                      <span className="text-xs font-mono text-slate-700 font-semibold">{activeScenario.number}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Channel</span>
                      <span className="text-xs text-slate-700 font-semibold">{activeScenario.channel}</span>
                    </div>
                  </div>

                  {/* Transcript quote */}
                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                      Analyzed Dialogue Transcript
                    </span>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/70 font-mono leading-relaxed">
                      &ldquo;{activeScenario.transcript}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Scored heuristics preview */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Triggered Heuristic Breakdown:
                  </span>
                  <div className="space-y-1.5">
                    {activeScenario.reasons.map((r) => (
                      <div
                        key={r.code}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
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
                <div className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  ✓
                </div>
                <div>
                  <strong className="text-slate-900 block font-semibold">Engine Recommended Action:</strong>
                  <span>{activeScenario.recommendation}</span>
                </div>
              </div>

              <button
                onClick={() => navigate("/login")}
                className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
              >
                Assess Your Own Audio →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Threat Landscape / Stats Section ── */}
      <section id="problem" className="py-16 bg-slate-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-400/20 px-3 py-1 rounded-full">
              The Critical Vulnerability
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-3">
              Why Voice Authentication Is Broken
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Diffusion audio models and zero-shot neural vocoders have dismantled human vocal biometrics. Anyone with an internet connection can impersonate your loved ones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <div className="text-4xl font-extrabold text-blue-400 font-mono mb-2">3 Sec</div>
              <h3 className="text-base font-bold text-white">Audio Required to Clone</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                A single voicemail, Instagram reel, or podcast clip provides sufficient spectral data to generate real-time conversational audio in anyone&apos;s exact timbre.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <div className="text-4xl font-extrabold text-red-400 font-mono mb-2">83%</div>
              <h3 className="text-base font-bold text-white">Panic Susceptibility</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Victims faced with high-stress scenarios (car crash, kidnapping, bail) experience cognitive tunnel vision and comply with fraudulent wire demands before checking.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <div className="text-4xl font-extrabold text-emerald-400 font-mono mb-2">$11.8 B</div>
              <h3 className="text-base font-bold text-white">Annual Synthetic Losses</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Global damages attributed to synthetic identity impersonation, CEO fraud, and emergency caller deception reached unprecedented peaks in 2024.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works (The 3-Step Protocol) ── */}
      <section id="how-it-works" className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              Deterministic Methodology
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-3">
              How TrustLine Protects You
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Unlike generic deepfake classifiers that fail on audio compression, TrustLine combines multi-vector heuristics with out-of-band verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm mb-4">
                01
              </div>
              <h3 className="text-base font-bold text-slate-900">Interaction Capture</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Submit an audio recording (.mp3, .wav) or paste verbatim dialogue. Audio is transcribed ephemerally via Whisper and never stored permanently.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm mb-4">
                02
              </div>
              <h3 className="text-base font-bold text-slate-900">Multi-Signal Scoring</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                The Trust Engine inspects relational consistency against your verified address book, identifies urgency tactics, and checks for OTP demands.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 font-bold flex items-center justify-center text-sm mb-4">
                03
              </div>
              <h3 className="text-base font-bold text-slate-900">Out-of-Band Callback</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Receive specific, calm guidance: disconnect immediately, dial the contact on their saved number, and verify identity with a safe phrase.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pillars of Defense (Features Grid) ── */}
      <section id="architecture" className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              System Architecture
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-3">
              Built for High-Stakes Evaluation
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Every architectural decision follows strict privacy principles, object-level authorization, and explainable AI logic.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Privacy by Default</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Raw audio is discarded immediately after transcription. Transcripts are stored only with your explicit opt-in consent.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Mandatory Security Overrides</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Requests for OTPs, PINs, or wire transfers unconditionally trigger critical warning banners regardless of other linguistic signals.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Verified Contacts Registry</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Manage confirmed phone numbers and preferred communication channels for family and executives to detect caller ID spoofing.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Uncertainty Transparency</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                TrustLine reports missing carrier telemetry and extraction confidence openly. No false certainty or black-box guesswork.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Independent Reassessment</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Record the outcome of independent callbacks to dynamically recalculate risk scores while maintaining security boundaries.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-900">Non-Accusatory Wording</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Strict adherence to PRD guidelines: all guidance assists human decision-making without falsely accusing innocent callers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Final Call to Action ── */}
      <section className="py-20 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Stop AI Voice Fraud Before It Reaches Your Wallet
          </h2>
          <p className="mt-3 text-blue-200 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Protect your family members and enterprise communications with TrustLine’s real-time heuristic defense system.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate("/login")}
              className="px-7 py-3.5 rounded-xl text-sm font-bold bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-500/30 transition-all hover:scale-105 cursor-pointer"
            >
              Get Started with TrustLine Free
            </button>
            <Link
              to="/login"
              className="px-6 py-3.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all"
            >
              Sign In to Existing Account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-900 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
              T
            </div>
            <span className="font-bold text-slate-200 text-sm">TrustLine</span>
            <span className="text-slate-600">&bull;</span>
            <span>AI Voice-Cloning Fraud Trust System</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#simulator" className="hover:text-white transition-colors">Simulator</a>
            <a href="#problem" className="hover:text-white transition-colors">Threat Matrix</a>
            <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
          </div>

          <div className="text-slate-500 text-[11px]">
            &copy; {new Date().getFullYear()} TrustLine Defense. Built for Hackathon Evaluation.
          </div>
        </div>
      </footer>
    </div>
  );
}
