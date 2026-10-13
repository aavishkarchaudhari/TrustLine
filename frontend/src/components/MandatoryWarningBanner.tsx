import React from "react";

interface MandatoryWarningBannerProps {
  className?: string;
}

export const MandatoryWarningBanner: React.FC<MandatoryWarningBannerProps> = ({
  className = "",
}) => {
  return (
    <div
      role="alert"
      className={`rounded-2xl border-2 border-red-500 bg-red-50/90 p-5 shadow-sm text-red-950 backdrop-blur-sm ${className}`}
    >
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-600/30">
          <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white tracking-wide uppercase">
              Mandatory Security Warning
            </span>
            <span className="text-xs font-semibold text-red-700">Immediate Action Required</span>
          </div>
          <h3 className="text-lg font-bold text-red-950 mt-1">
            Suspicious Credential or Funds Request Detected
          </h3>
          <p className="text-sm text-red-900 mt-1 leading-relaxed">
            The caller requested an <strong>OTP, PIN, banking password, or urgent fund transfer</strong>.
            Legitimate institutions and emergency responders <span className="underline decoration-red-400 font-semibold">never</span> demand one-time passcodes or immediate wire transfers over unverified phone calls.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 border border-red-200 text-xs font-medium text-red-900">
              <span className="w-2 h-2 rounded-full bg-red-600"></span>
              <strong>DO NOT</strong> read aloud any SMS code or app notification
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 border border-red-200 text-xs font-medium text-red-900">
              <span className="w-2 h-2 rounded-full bg-red-600"></span>
              <strong>HANG UP</strong> immediately and verify via trusted channel
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
