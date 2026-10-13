import React, { useState } from "react";
import type { VerificationOutcome, VerificationCreate } from "../types";

interface VerificationStepsProps {
  onRecordVerification?: (payload: VerificationCreate) => Promise<void>;
  isLoading?: boolean;
  hasMandatoryWarning?: boolean;
}

export const VerificationSteps: React.FC<VerificationStepsProps> = ({
  onRecordVerification,
  isLoading = false,
  hasMandatoryWarning = false,
}) => {
  const [selectedMethod, setSelectedMethod] = useState("callback_on_saved_number");
  const [completedChecklist, setCompletedChecklist] = useState<Record<string, boolean>>({
    hangup: false,
    saved_number: false,
    duress_phrase: false,
  });

  const toggleCheck = (id: string) => {
    setCompletedChecklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOutcomeClick = async (outcome: VerificationOutcome) => {
    if (!onRecordVerification) return;
    await onRecordVerification({
      method: selectedMethod,
      outcome,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-base font-bold text-slate-900">
            Independent Verification Checklist (Phase 7)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Do not rely solely on caller-provided channels or claims.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full">
          Out-of-Band Protocol
        </span>
      </div>

      {/* Checklist items */}
      <div className="space-y-2.5">
        <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={completedChecklist.hangup}
            onChange={() => toggleCheck("hangup")}
            className="mt-1 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
          />
          <div className="text-xs leading-relaxed">
            <strong className="text-slate-900 block font-semibold">1. Disconnect current interaction</strong>
            <span className="text-slate-600">
              End the incoming call or chat immediately. Legitimate callers will never object to an independent callback.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={completedChecklist.saved_number}
            onChange={() => toggleCheck("saved_number")}
            className="mt-1 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
          />
          <div className="text-xs leading-relaxed">
            <strong className="text-slate-900 block font-semibold">2. Call verified number from your address book</strong>
            <span className="text-slate-600">
              Dial the trusted contact using the phone number stored in your trusted contacts list, NOT the incoming caller ID.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={completedChecklist.duress_phrase}
            onChange={() => toggleCheck("duress_phrase")}
            className="mt-1 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
          />
          <div className="text-xs leading-relaxed">
            <strong className="text-slate-900 block font-semibold">3. Confirm identity via safe word or personal memory</strong>
            <span className="text-slate-600">
              Ask a question only the real person would know that cannot be discovered from social media or public records.
            </span>
          </div>
        </label>
      </div>

      {/* Method selector */}
      <div className="pt-2">
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Verification Method Used:
        </label>
        <select
          value={selectedMethod}
          onChange={(e) => setSelectedMethod(e.target.value)}
          className="w-full text-xs rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="callback_on_saved_number">Direct Callback to Saved Number</option>
          <option value="in_person_confirmation">In-Person Confirmation</option>
          <option value="family_safeword">Family Code Word / Challenge Question</option>
          <option value="alternate_trusted_contact">Contacted Mutual Family Member / Colleague</option>
        </select>
      </div>

      {hasMandatoryWarning && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <strong>Notice:</strong> Even if identity is verified, never disclose one-time SMS verification passcodes (OTP).
        </div>
      )}

      {/* Outcome Actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => handleOutcomeClick("succeeded")}
          className="flex-1 min-w-[140px] inline-flex justify-center items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 disabled:opacity-50 transition-all"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          Verification Succeeded
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => handleOutcomeClick("failed")}
          className="flex-1 min-w-[140px] inline-flex justify-center items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20 disabled:opacity-50 transition-all"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Verification Failed
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => handleOutcomeClick("not_attempted")}
          className="inline-flex justify-center items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 transition-all"
        >
          Not Attempted
        </button>
      </div>
    </div>
  );
};
