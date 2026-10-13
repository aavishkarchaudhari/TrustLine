import React from "react";
import type { RiskLevel } from "../types";

interface RecommendedActionProps {
  actionText: string;
  level: RiskLevel;
}

export const RecommendedAction: React.FC<RecommendedActionProps> = ({
  actionText,
  level,
}) => {
  const getHeaderInfo = (lvl: RiskLevel) => {
    switch (lvl) {
      case "Critical":
        return {
          title: "Immediate Safeguard Protocol",
          badge: "Urgent",
          badgeClass: "bg-red-100 text-red-800 border-red-200",
          iconBg: "bg-red-500",
        };
      case "High":
        return {
          title: "High Caution Advised",
          badge: "High Priority",
          badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
          iconBg: "bg-orange-500",
        };
      case "Medium":
        return {
          title: "Verification Recommended",
          badge: "Verification Needed",
          badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
          iconBg: "bg-amber-500",
        };
      default:
        return {
          title: "Standard Precaution",
          badge: "Low Risk",
          badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
          iconBg: "bg-emerald-500",
        };
    }
  };

  const info = getHeaderInfo(level);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg ${info.iconBg} flex items-center justify-center text-white shadow-sm`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-900">{info.title}</h4>
            <span className="text-xs text-slate-500">Recommended guidance from Trust Engine</span>
          </div>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${info.badgeClass}`}>
          {info.badge}
        </span>
      </div>

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
        <p className="text-sm text-slate-800 leading-relaxed font-medium">
          {actionText}
        </p>
      </div>

      <div className="pt-2 text-xs text-slate-500 flex items-center gap-2">
        <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>
          Independent channel callback is the single most effective countermeasure against voice clone impersonation.
        </span>
      </div>
    </div>
  );
};
