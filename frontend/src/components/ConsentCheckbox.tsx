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
    <div className="rounded-xl border border-[#D9E2EC] bg-[#F8FBFE] p-4">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1976D2] focus:ring-[#1976D2]"
        />
        <div className="text-xs leading-relaxed">
          <strong className="block text-sm font-semibold text-[#243B53]">
            Save this transcript to assessment history
          </strong>
          <span className="mt-1 block text-sm text-[#486581]">
            Save it for review later. If left unchecked, it is removed after scoring.
          </span>
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#125AA0]">
            <svg className="h-4 w-4 text-[#1976D2]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span>Raw audio is not retained.</span>
          </div>
        </div>
      </label>
    </div>
  );
};
