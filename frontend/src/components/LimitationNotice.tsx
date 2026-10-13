import React from "react";

interface LimitationNoticeProps {
  customText?: string;
  className?: string;
}

export const LimitationNotice: React.FC<LimitationNoticeProps> = ({
  customText,
  className = "",
}) => {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-500 leading-relaxed ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <svg
          className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <div>
          <span className="font-semibold text-slate-700 block mb-0.5">
            System Operational Limitation & Trust Disclaimer
          </span>
          <p>
            {customText ||
              "TrustLine assessments provide heuristic risk indicators to assist human decision-making and are not a legal or forensic guarantee of identity. Generative AI voice clones can be highly convincing, and caller ID display can be falsified through carrier trunk manipulation. Always perform independent, out-of-band verification before transferring money or disclosing sensitive credentials."}
          </p>
        </div>
      </div>
    </div>
  );
};
