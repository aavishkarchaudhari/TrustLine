import React from "react";

interface ConsentCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export const ConsentCheckbox: React.FC<ConsentCheckboxProps> = ({
  checked,
  onChange,
  id = "consent-store-transcript",
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 transition-all">
      <label htmlFor={id} className="flex items-start gap-3 cursor-pointer">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
        />
        <div className="text-xs leading-relaxed">
          <strong className="text-slate-900 block font-semibold">
            Persist call transcript for history and reassessment
          </strong>
          <span className="text-slate-600">
            By checking this box, you consent to securely storing the analyzed transcript in your private account history. If unchecked, your transcript is evaluated strictly in-memory and immediately purged after the assessment score is generated.
          </span>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-blue-700 font-medium">
            <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span>Privacy Guarantee: Raw audio files are discarded immediately after transcription.</span>
          </div>
        </div>
      </label>
    </div>
  );
};
