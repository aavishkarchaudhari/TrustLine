import React from "react";
import type { RiskLevel } from "../types";

export interface RiskScoreGaugeProps {
  score: number;
  displayScore?: string;
  level?: RiskLevel;
  size?: number;
  label?: string;
  unit?: string;
  minLabel?: string;
  maxLabel?: string;
  offline?: boolean;
}

export const RiskScoreGauge: React.FC<RiskScoreGaugeProps> = ({
  score,
  displayScore,
  level,
  size = 180,
  label = "Risk Score",
  unit = "",
  minLabel = "0",
  maxLabel = "100",
  offline = false,
}) => {
  // Clamped score between 0 and 100
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

  // Gauge calculation for semi-circular arc (stroke-dasharray)
  const radius = 68;
  const strokeWidth = 12;
  const circumference = Math.PI * radius; // Half circle circumference
  const strokeDashoffset = offline
    ? circumference
    : circumference - (normalizedScore / 100) * circumference;

  const resolvedLevel: RiskLevel =
    level ||
    (normalizedScore >= 75
      ? "Critical"
      : normalizedScore >= 50
      ? "High"
      : normalizedScore >= 25
      ? "Medium"
      : "Low");

  const colorConfig: Record<RiskLevel, { stroke: string; glow: string; text: string }> = {
    Low: {
      stroke: "#10B981", // emerald-500
      glow: "rgba(16, 185, 129, 0.25)",
      text: "text-emerald-600",
    },
    Medium: {
      stroke: "#F59E0B", // amber-500
      glow: "rgba(245, 158, 11, 0.25)",
      text: "text-amber-600",
    },
    High: {
      stroke: "#F97316", // orange-500
      glow: "rgba(249, 115, 22, 0.25)",
      text: "text-orange-600",
    },
    Critical: {
      stroke: "#DC2626", // red-600
      glow: "rgba(220, 38, 38, 0.35)",
      text: "text-red-600",
    },
  };

  const currentTheme = colorConfig[resolvedLevel] || colorConfig.Low;
  const filterId = `gaugeShadow-${label.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <div className="flex flex-col items-center justify-center relative select-none">
      <svg
        width={size}
        height={size * 0.62}
        viewBox="0 0 180 110"
        className="overflow-visible"
      >
        <defs>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor={offline ? "rgba(0,0,0,0.05)" : currentTheme.glow} />
          </filter>
        </defs>

        {/* Background track */}
        <path
          d="M 22 96 A 68 68 0 0 1 158 96"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Colored progress arc */}
        {!offline && (
          <path
            d="M 22 96 A 68 68 0 0 1 158 96"
            fill="none"
            stroke={currentTheme.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            filter={`url(#${filterId})`}
            className="transition-all duration-1000 ease-out"
          />
        )}

        {/* Ticks & Markers */}
        <text x="24" y="108" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">{minLabel}</text>
        <text x="90" y="22" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">50</text>
        <text x="156" y="108" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">{maxLabel}</text>
      </svg>

      {/* Center value overlay */}
      <div className="-mt-14 flex flex-col items-center">
        {offline ? (
          <>
            <span className="text-3xl font-extrabold tracking-tight font-mono text-slate-400">
              —
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5">
              Offline
            </span>
          </>
        ) : (
          <>
            <div className="flex items-baseline">
              <span className={`text-3xl font-extrabold tracking-tight font-mono ${currentTheme.text}`}>
                {displayScore ?? normalizedScore}
              </span>
              {unit && (
                <span className={`text-sm font-bold font-mono ml-0.5 ${currentTheme.text}`}>
                  {unit}
                </span>
              )}
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5">
              {label}
            </span>
          </>
        )}
      </div>
    </div>
  );
};
