import React from "react";
import type { RiskLevel } from "../types";

interface RiskScoreGaugeProps {
  score: number;
  level: RiskLevel;
  size?: number;
}

export const RiskScoreGauge: React.FC<RiskScoreGaugeProps> = ({
  score,
  level,
  size = 200,
}) => {
  // Clamped score between 0 and 100
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

  // Gauge calculation for semi-circular arc (stroke-dasharray)
  const radius = 70;
  const strokeWidth = 14;
  const circumference = Math.PI * radius; // Half circle circumference
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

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

  const currentTheme = colorConfig[level] || colorConfig.Low;

  return (
    <div className="flex flex-col items-center justify-center relative select-none">
      <svg
        width={size}
        height={size * 0.65}
        viewBox="0 0 180 115"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="35%" stopColor="#F59E0B" />
            <stop offset="70%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
          <filter id="gaugeShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor={currentTheme.glow} />
          </filter>
        </defs>

        {/* Background track */}
        <path
          d="M 20 100 A 70 70 0 0 1 160 100"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Colored progress arc */}
        <path
          d="M 20 100 A 70 70 0 0 1 160 100"
          fill="none"
          stroke={currentTheme.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          filter="url(#gaugeShadow)"
          className="transition-all duration-1000 ease-out"
        />

        {/* Ticks & Markers */}
        <text x="22" y="112" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">0</text>
        <text x="90" y="24" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">50</text>
        <text x="158" y="112" fill="#94A3B8" fontSize="9" fontWeight="600" textAnchor="middle">100</text>
      </svg>

      {/* Center value overlay */}
      <div className="-mt-12 flex flex-col items-center">
        <span className={`text-4xl font-extrabold tracking-tight font-mono ${currentTheme.text}`}>
          {normalizedScore}
        </span>
        <span className="text-xs uppercase font-semibold tracking-wider text-slate-500 mt-0.5">
          Risk Score
        </span>
      </div>
    </div>
  );
};
