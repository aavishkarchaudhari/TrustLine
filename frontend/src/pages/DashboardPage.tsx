import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import type { UserResponse, HealthStatus } from "../types";

export default function DashboardPage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      apiClient.getMe().catch(() => null),
      apiClient.getHealth().catch(() => null),
    ]).then(([userData, healthData]) => {
      if (!userData) {
        apiClient.clearToken();
        navigate("/login", { replace: true });
        return;
      }
      setUser(userData);
      setHealth(healthData);
      setLoading(false);
    });
  }, [navigate]);

  const handleLogout = () => {
    apiClient.clearToken();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-900 to-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-900 to-slate-950">
      {/* ---- Header ---- */}
      <header className="border-b border-gray-800/50 bg-gray-950/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.8"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Trust
              <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                Line
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-200">
                {user?.display_name}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <div className="w-px h-8 bg-gray-800 hidden sm:block" />
            <button
              id="logout-button"
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-400 px-3 py-2 rounded-xl hover:bg-red-500/10 transition-all duration-200 cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.8"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* ---- Main ---- */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-1.5">
            Welcome back, {user?.display_name?.split(" ")[0]} 👋
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed">
            Your TrustLine dashboard — assess voice interactions and manage
            trusted contacts.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* System Status */}
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/40 rounded-2xl p-6 hover:border-gray-600/50 transition-all duration-300">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                System Status
              </h3>
            </div>
            <div className="space-y-3.5">
              <StatusRow
                label="Service"
                value={health?.status || "unknown"}
                ok={health?.status === "ok"}
              />
              <div className="h-px bg-gray-700/30" />
              <StatusRow
                label="Database"
                value={health?.database || "unknown"}
                ok={health?.database === "connected"}
              />
              <div className="h-px bg-gray-700/30" />
              <div className="flex items-center justify-between">
                <span className="text-gray-500 text-sm">Version</span>
                <span className="text-gray-300 text-sm font-mono">0.1.0</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/40 rounded-2xl p-6 hover:border-gray-600/50 transition-all duration-300">
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-5">
              Quick Actions
            </h3>
            <div className="space-y-3">
              <ActionButton
                label="New Assessment"
                description="Analyze a voice interaction"
                icon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605" />
                  </svg>
                }
                disabled
              />
              <ActionButton
                label="Manage Contacts"
                description="Add trusted contacts"
                icon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
                  </svg>
                }
                onClick={() => navigate("/contacts")}
              />
            </div>
          </div>

          {/* Getting Started */}
          <div className="bg-gradient-to-br from-blue-500/8 to-indigo-500/8 backdrop-blur-sm border border-blue-500/15 rounded-2xl p-6 hover:border-blue-500/25 transition-all duration-300">
            <h3 className="text-sm font-semibold text-blue-300 uppercase tracking-wider mb-4">
              Getting Started
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed mb-3">
              TrustLine helps you evaluate suspicious voice interactions by
              analyzing caller identity, request content, and behavioral signals.
            </p>
            <div className="space-y-2 mt-4">
              <StepItem number={1} text="Add your trusted contacts" />
              <StepItem number={2} text="Submit a suspicious interaction" />
              <StepItem number={3} text="Review the risk assessment" />
              <StepItem number={4} text="Verify independently if needed" />
            </div>
            <p className="text-gray-600 text-xs mt-4 pt-3 border-t border-gray-700/30">
              Assessment features are coming in the next phases.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---- Helper components ---- */

function StatusRow({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full ${
            ok ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
          }`}
        />
        <span
          className={`text-sm font-medium capitalize ${
            ok ? "text-emerald-400" : "text-amber-400"
          }`}
        >
          {value}
        </span>
      </span>
    </div>
  );
}

function ActionButton({
  label,
  description,
  icon,
  disabled = false,
  onClick,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 ${
        disabled
          ? "border-gray-700/20 bg-gray-800/20 opacity-40 cursor-not-allowed"
          : "border-gray-700/40 bg-gray-800/30 hover:bg-gray-700/30 hover:border-gray-600/50 cursor-pointer"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="text-gray-500">{icon}</div>
        <div>
          <p className="text-sm font-medium text-gray-200">{label}</p>
          <p className="text-xs text-gray-600">{description}</p>
        </div>
      </div>
    </button>
  );
}

function StepItem({ number, text }: { number: number; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-6 h-6 rounded-full bg-blue-500/15 border border-blue-500/20 flex items-center justify-center shrink-0">
        <span className="text-xs font-bold text-blue-400">{number}</span>
      </div>
      <span className="text-sm text-gray-400">{text}</span>
    </div>
  );
}
