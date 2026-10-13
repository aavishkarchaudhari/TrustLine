import React from "react";
import type { RiskLevel } from "../types";

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  size?: "sm" | "md" | "lg";
}

/**
 * RiskBadge displays risk level adhering to PRD requirements:
 * - Color is never used alone; accompanied by text and icon.
 * - Non-accusatory language.
 */
export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, score, size = "md" }) => {
  const configs = {
    Low: {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20",
      icon: (
        <svg className="w-3.5 h-3.5 mr-1 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      ),
      label: "Low Risk",
    },
    Medium: {
      bg: "bg-amber-50 text-amber-800 border-amber-200 ring-amber-500/20",
      icon: (
        <svg className="w-3.5 h-3.5 mr-1 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      label: "Medium Risk",
    },
    High: {
      bg: "bg-orange-50 text-orange-800 border-orange-200 ring-orange-500/20",
      icon: (
        <svg className="w-3.5 h-3.5 mr-1 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      label: "High Risk",
    },
    Critical: {
      bg: "bg-red-50 text-red-800 border-red-200 ring-red-500/20 animate-pulse",
      icon: (
        <svg className="w-3.5 h-3.5 mr-1 text-red-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      ),
      label: "Critical Risk",
    },
  };

  const config = configs[level] || configs.Low;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs font-medium",
    md: "px-2.5 py-1 text-xs font-semibold",
    lg: "px-3.5 py-1.5 text-sm font-bold",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border ring-1 ${config.bg} ${sizeClasses[size]} tracking-tight transition-all`}
    >
      {config.icon}
      <span>{config.label}</span>
      {score !== undefined && (
        <span className="ml-1.5 opacity-80 font-mono text-[11px]">({score}/100)</span>
      )}
    </span>
  );
};
