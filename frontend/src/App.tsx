import { useState, useEffect, useCallback } from "react";

interface HealthStatus {
  status: string;
  service: string;
  database: string;
}

function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: HealthStatus) => {
        setHealth(data);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setHealth(null);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* ---- Branding ---- */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white tracking-tight">
            Trust<span className="text-blue-400">Line</span>
          </h1>
          <p className="text-gray-400 mt-2 text-sm">
            AI Voice-Cloning Fraud Trust System
          </p>
        </div>

        {/* ---- Status card ---- */}
        <div className="bg-gray-800/50 backdrop-blur-lg border border-gray-700/60 rounded-2xl p-6 shadow-2xl">
          <h2 className="text-lg font-semibold text-white mb-5">
            System Status
          </h2>

          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-3 text-blue-400">
              <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Checking backend&hellip;</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <p className="text-red-400 text-sm font-medium">
                Connection Error
              </p>
              <p className="text-red-300/70 text-xs mt-1">{error}</p>
              <button
                id="retry-button"
                onClick={checkHealth}
                className="mt-3 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 px-4 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Connected */}
          {health && !loading && (
            <div className="space-y-4">
              <StatusRow
                label="Service"
                value={health.status}
                ok={health.status === "ok"}
              />
              <div className="h-px bg-gray-700/60" />
              <StatusRow
                label="Database"
                value={health.database}
                ok={health.database === "connected"}
              />
              <div className="h-px bg-gray-700/60" />
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Version</span>
                <span className="text-gray-300 text-sm font-medium">
                  0.1.0
                </span>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-gray-600 text-xs mt-8">
          Phase 0 &middot; Project Setup
        </p>
      </div>
    </div>
  );
}

/* ---- helpers ---- */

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
      <span className="text-gray-400 text-sm">{label}</span>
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

export default App;
