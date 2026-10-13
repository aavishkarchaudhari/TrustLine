import React from "react";
import type { RiskReason } from "../types";

interface ReasonListProps {
  reasons: RiskReason[];
}

export const ReasonList: React.FC<ReasonListProps> = ({ reasons }) => {
  if (!reasons || reasons.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-center text-slate-500 text-sm">
        No significant risk indicators identified for this interaction.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reasons.map((reason, idx) => {
        const isHighImpact = reason.points >= 25;
        const isMediumImpact = reason.points >= 15 && reason.points < 25;
        const badgeColor = isHighImpact
          ? "bg-red-50 text-red-700 border-red-200"
          : isMediumImpact
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-blue-50 text-blue-700 border-blue-200";

        return (
          <div
            key={reason.code + idx}
            className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium border ${badgeColor}`}
                >
                  {reason.code}
                </span>
                {isHighImpact && (
                  <span className="text-[11px] font-semibold text-red-600 bg-red-100/50 px-1.5 py-0.5 rounded">
                    High Impact
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-800 leading-snug">
                {reason.text}
              </p>
            </div>
            <div className="flex-shrink-0 flex items-center">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                  reason.points > 0
                    ? "bg-slate-100 text-slate-900 border border-slate-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {reason.points > 0 ? `+${reason.points}` : reason.points} pts
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
