import { useEffect, useState } from "react";
import { fetchDashboardSummary, type DashboardSummary } from "../api/dashboard";
import { ActivityFeed } from "../components/ActivityFeed";
import { HorizontalBarChart, type BarDatum } from "../components/HorizontalBarChart";
import { StatTile } from "../components/StatTile";
import { useAuth } from "../auth/AuthContext";

// Categorical order + color assignment is fixed per chart (never re-sorted by
// value) — see LEARNING_GUIDE.md Lesson 10 for why. Colors are the dataviz
// skill's validated dark-mode categorical slots, re-validated against this
// app's actual surface color (Tailwind slate-950, #020617), not the skill's
// default dark surface.
const INCIDENT_STATUS_ORDER: [string, string][] = [
  ["open", "#3987e5"],
  ["under_review", "#199e70"],
  ["closed", "#c98500"],
];

const PATROL_STATUS_ORDER: [string, string][] = [
  ["planned", "#3987e5"],
  ["active", "#199e70"],
  ["completed", "#c98500"],
  ["cancelled", "#008300"],
];

// Priority is a 4-step severity ladder, a direct fit for the skill's reserved
// status palette (good/warning/serious/critical) rather than generic categorical
// hues — see LEARNING_GUIDE.md Lesson 10.
const PRIORITY_ORDER: [string, string][] = [
  ["low", "#0ca30c"],
  ["medium", "#fab219"],
  ["high", "#ec835a"],
  ["critical", "#d03b3b"],
];

function toBarData(counts: Record<string, number>, order: [string, string][]): BarDatum[] {
  return order.map(([key, color]) => ({
    label: key.replaceAll("_", " "),
    value: counts[key] ?? 0,
    color,
  }));
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardSummary()
      .then(setSummary)
      .catch(() => setError("Could not load dashboard data."));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-base font-semibold">GAF Operational Awareness Platform</h1>
          <p className="text-xs text-slate-500">Demo — simulated data only</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-400">
            {user?.full_name} · {user?.role}
          </span>
          <button
            onClick={logout}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {error && (
          <div className="rounded-lg border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {!error && !summary && <p className="text-sm text-slate-500">Loading dashboard…</p>}

        {summary && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatTile label="Total incidents" value={summary.incidents_total} />
              <StatTile label="Open incidents" value={summary.incidents_by_status.open ?? 0} />
              <StatTile label="Active patrols" value={summary.patrols_by_status.active ?? 0} />
              <StatTile label="Facilities" value={summary.facilities_total} />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <HorizontalBarChart
                title="Incidents by status"
                data={toBarData(summary.incidents_by_status, INCIDENT_STATUS_ORDER)}
              />
              <HorizontalBarChart
                title="Incidents by priority"
                data={toBarData(summary.incidents_by_priority, PRIORITY_ORDER)}
              />
              <HorizontalBarChart
                title="Patrols by status"
                data={toBarData(summary.patrols_by_status, PATROL_STATUS_ORDER)}
              />
              <ActivityFeed items={summary.recent_activity} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
