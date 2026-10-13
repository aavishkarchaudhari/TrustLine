import React from "react";
import type { UncertaintyInfo } from "../types";

interface UncertaintyPanelProps {
  missingData: string[];
  uncertainty: UncertaintyInfo | null;
}

export const UncertaintyPanel: React.FC<UncertaintyPanelProps> = ({
  missingData,
  uncertainty,
}) => {
  const formatMissingDataLabel = (key: string): string => {
    const map: Record<string, string> = {
      spoof_analysis_not_run: "Caller ID Spoof Analysis (Telephony signaling not available)",
      audio_acoustic_features_unavailable: "Acoustic Synthetic Voice Analysis (Raw audio not retained)",
      channel_metadata_unverified: "Carrier Metadata (User-entered interaction channel)",
      contact_history_sparse: "Caller History (Limited previous interaction baseline)",
      telephony_carrier_lookup_skipped: "Carrier Reputational Lookup (Live CNAM / STIR/SHAKEN unverified)",
    };
    return map[key] || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
          <h4 className="text-sm font-semibold text-slate-800">
            System Confidence & Uncertainty Factors
          </h4>
        </div>
        <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
          Transparency Log
        </span>
      </div>

      {/* Confidence Indicators */}
      {uncertainty && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between items-center text-xs mb-1">
              <span className="text-slate-600 font-medium">Transcript Confidence</span>
              <span className="font-mono font-semibold text-slate-800">
                {uncertainty.transcript_confidence !== null
                  ? `${Math.round(uncertainty.transcript_confidence * 100)}%`
                  : "N/A"}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: `${
                    uncertainty.transcript_confidence !== null
                      ? uncertainty.transcript_confidence * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between items-center text-xs mb-1">
              <span className="text-slate-600 font-medium">Extraction Confidence</span>
              <span className="font-mono font-semibold text-slate-800">
                {uncertainty.extraction_confidence !== null
                  ? `${Math.round(uncertainty.extraction_confidence * 100)}%`
                  : "N/A"}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-violet-600 h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: `${
                    uncertainty.extraction_confidence !== null
                      ? uncertainty.extraction_confidence * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Missing Data Signals */}
      <div>
        <span className="text-xs font-semibold text-slate-700 block mb-2">
          Signals Not Available in this Assessment:
        </span>
        {missingData.length === 0 ? (
          <p className="text-xs text-slate-500 italic">All evaluated signals were present.</p>
        ) : (
          <ul className="space-y-1.5">
            {missingData.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 text-xs text-slate-600 bg-white/60 px-2.5 py-1.5 rounded-lg border border-slate-200/80"
              >
                <svg className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{formatMissingDataLabel(item)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
