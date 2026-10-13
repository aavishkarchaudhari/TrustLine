import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { ConsentCheckbox } from "../components/ConsentCheckbox";
import { apiClient } from "../api/client";
import { useCreateAssessment, useCreateAssessmentAudio } from "../api/assessments";
import type { ContactResponse, Channel } from "../types";

export default function NewAssessmentPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [mode, setMode] = useState<"transcript" | "audio">("transcript");

  // Form fields
  const [transcript, setTranscript] = useState("");
  const [reportedNumber, setReportedNumber] = useState("");
  const [claimedIdentity, setClaimedIdentity] = useState("");
  const [channel, setChannel] = useState<Channel>("cellular_call");
  const [callTimestamp, setCallTimestamp] = useState("");
  const [consentToStore, setConsentToStore] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  const createAssessmentMutation = useCreateAssessment();
  const createAudioMutation = useCreateAssessmentAudio();
  const isSubmitting = createAssessmentMutation.isPending || createAudioMutation.isPending;

  useEffect(() => {
    apiClient
      .listContacts()
      .then((data) => setContacts(data))
      .catch(() => {});
  }, []);

  const handleContactSelect = (contactName: string) => {
    setClaimedIdentity(contactName);
    const matched = contacts.find((c) => c.display_name === contactName);
    if (matched && matched.verified_numbers && matched.verified_numbers.length > 0) {
      // Suggest their verified number or fill it
      if (!reportedNumber) {
        setReportedNumber(matched.verified_numbers[0]);
      }
    }
  };

  // Sample scenarios for easy demo/testing in hackathon
  const loadScenario = (type: "emergency" | "bank_otp" | "safe") => {
    if (type === "emergency") {
      setClaimedIdentity("Alex (Son)");
      setReportedNumber("+1-555-0199");
      setChannel("cellular_call");
      setTranscript(
        "Dad, it's me Alex! I'm in huge trouble. My car crashed into someone and I'm at the county detention precinct right now. The public attorney said I need bail immediately or I will be transferred to county jail. Please wire $3,500 to this cash app or gift card immediately and don't tell mom, she'll panic!"
      );
    } else if (type === "bank_otp") {
      setClaimedIdentity("Chase Fraud Security");
      setReportedNumber("+1-800-935-9935");
      setChannel("cellular_call");
      setTranscript(
        "Hello, this is officer Miller from Fraud Prevention Unit at Chase. We noticed unauthorized international debit transactions totaling $2,400. To block the transfer, I just sent a 6-digit one-time passcode to your mobile phone. Please read back the OTP immediately to verify account ownership."
      );
    } else {
      setClaimedIdentity("Sarah (Wife)");
      setReportedNumber("+1-555-0142");
      setChannel("cellular_call");
      setTranscript(
        "Hey honey, just finished the grocery run at Trader Joe's. Did you want oat milk or almond milk? I'll be home in about twenty minutes, see you soon!"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === "transcript") {
      if (!transcript.trim()) {
        setFormError("Please enter or paste the interaction transcript.");
        return;
      }
      try {
        const result = await createAssessmentMutation.mutateAsync({
          transcript: transcript.trim(),
          reported_caller_number: reportedNumber.trim(),
          claimed_identity: claimedIdentity.trim(),
          channel,
          call_timestamp: callTimestamp ? new Date(callTimestamp).toISOString() : undefined,
          consent_to_store_transcript: consentToStore,
          metadata_source: "user_entered",
        });
        navigate(`/assessments/${result.assessment_id}`);
      } catch (err: unknown) {
        setFormError(err instanceof Error ? err.message : "Failed to analyze interaction.");
      }
    } else {
      if (!audioFile) {
        setFormError("Please upload an audio file (.mp3, .wav, .m4a, .ogg).");
        return;
      }
      try {
        const formData = new FormData();
        formData.append("file", audioFile);
        if (reportedNumber) formData.append("reported_caller_number", reportedNumber.trim());
        if (claimedIdentity) formData.append("claimed_identity", claimedIdentity.trim());
        formData.append("channel", channel);
        if (callTimestamp) formData.append("call_timestamp", new Date(callTimestamp).toISOString());
        formData.append("metadata_source", "audio_upload");
        formData.append("consent_to_store_transcript", String(consentToStore));

        const result = await createAudioMutation.mutateAsync(formData);
        navigate(`/assessments/${result.assessment_id}`);
      } catch (err: unknown) {
        setFormError(err instanceof Error ? err.message : "Failed to process audio recording.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Phase 6 Analysis Engine
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              New Fraud Risk Assessment
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Input call audio or transcript to evaluate voice-clone indicators and social engineering tactics.
            </p>
          </div>

          {/* Quick Demo Pre-fills */}
          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Demo Scenarios:</span>
            <button
              type="button"
              onClick={() => loadScenario("emergency")}
              className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors"
            >
              🚨 Bail Scam
            </button>
            <button
              type="button"
              onClick={() => loadScenario("bank_otp")}
              className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
            >
              💳 Bank OTP
            </button>
            <button
              type="button"
              onClick={() => loadScenario("safe")}
              className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              ✓ Safe Call
            </button>
          </div>
        </div>

        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-start gap-3">
            <svg className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1 font-medium">{formError}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Input Format Selector */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                1. Voice Interaction Content
              </h2>
              <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setMode("transcript")}
                  className={`px-3 py-1 font-semibold rounded-md transition-all ${
                    mode === "transcript"
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Text Transcript
                </button>
                <button
                  type="button"
                  onClick={() => setMode("audio")}
                  className={`px-3 py-1 font-semibold rounded-md transition-all ${
                    mode === "audio"
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Audio Upload (ASR)
                </button>
              </div>
            </div>

            {mode === "transcript" ? (
              <div className="space-y-2">
                <label htmlFor="transcript" className="block text-xs font-semibold text-slate-700">
                  Call Dialogue / Transcript <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="transcript"
                  rows={6}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Paste verbatim dialogue from the caller, voicemail transcript, or speech notes..."
                  className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 p-3.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all font-mono leading-relaxed"
                  required
                />
                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>Captures linguistic cues, coercive urgency, and credential requests.</span>
                  <span>{transcript.length} characters</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Audio Recording File (.mp3, .wav, .m4a, .ogg) <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-blue-400 transition-colors bg-slate-50/50">
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.webm"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAudioFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    id="audio-upload-input"
                  />
                  <label htmlFor="audio-upload-input" className="cursor-pointer block">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center mb-2">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <span className="text-xs font-bold text-blue-600 hover:underline">
                      Click to choose audio file
                    </span>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      {audioFile ? `Selected: ${audioFile.name} (${(audioFile.size / 1024 / 1024).toFixed(2)} MB)` : "Max file size: 25 MB"}
                    </span>
                  </label>
                </div>
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-blue-800 flex items-center gap-2">
                  <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>
                    Privacy Guarantee: Audio is transcribed via Whisper in-memory and discarded immediately after scoring.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Caller & Channel Metadata */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
              2. Caller & Channel Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reported-number" className="block text-xs font-semibold text-slate-700 mb-1">
                  Reported Caller ID / Number
                </label>
                <input
                  id="reported-number"
                  type="text"
                  value={reportedNumber}
                  onChange={(e) => setReportedNumber(e.target.value)}
                  placeholder="+1-555-0199 or Unknown"
                  className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                />
              </div>

              <div>
                <label htmlFor="claimed-identity" className="block text-xs font-semibold text-slate-700 mb-1">
                  Claimed Identity / Organization
                </label>
                <div className="relative">
                  <input
                    id="claimed-identity"
                    type="text"
                    value={claimedIdentity}
                    onChange={(e) => setClaimedIdentity(e.target.value)}
                    placeholder="e.g. Alex (Son), Chase Bank, IRS"
                    className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  {contacts.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="text-[10px] text-slate-400 self-center">Contacts:</span>
                      {contacts.slice(0, 3).map((c) => (
                        <button
                          key={c.contact_id}
                          type="button"
                          onClick={() => handleContactSelect(c.display_name)}
                          className="text-[10px] bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-700"
                        >
                          {c.display_name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="channel" className="block text-xs font-semibold text-slate-700 mb-1">
                  Interaction Channel
                </label>
                <select
                  id="channel"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as Channel)}
                  className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                >
                  <option value="cellular_call">Cellular Voice Call</option>
                  <option value="whatsapp">WhatsApp Voice / Audio</option>
                  <option value="telegram">Telegram Audio</option>
                  <option value="sms">SMS Text Message</option>
                  <option value="video_call">Video Conference (Zoom/Meet)</option>
                  <option value="email">Email Follow-Up</option>
                  <option value="unknown">Unknown Channel</option>
                </select>
              </div>

              <div>
                <label htmlFor="call-timestamp" className="block text-xs font-semibold text-slate-700 mb-1">
                  Call Date & Time (Optional)
                </label>
                <input
                  id="call-timestamp"
                  type="datetime-local"
                  value={callTimestamp}
                  onChange={(e) => setCallTimestamp(e.target.value)}
                  className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Privacy & Consent */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
              3. Privacy & Storage Settings
            </h2>
            <ConsentCheckbox checked={consentToStore} onChange={setConsentToStore} />
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Evaluating Risk Heuristics…</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span>Evaluate Risk Score</span>
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
