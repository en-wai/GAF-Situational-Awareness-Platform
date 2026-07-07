import { useEffect, useState } from "react";
import { fetchDashboardSummary, type DashboardSummary } from "../api/dashboard";
import { ActivityFeed } from "../components/ActivityFeed";
import { AppHeader } from "../components/AppHeader";
import { HorizontalBarChart, type BarDatum } from "../components/HorizontalBarChart";
import { StatTile } from "../components/StatTile";
import { INCIDENT_STATUS_ORDER, PATROL_STATUS_ORDER, PRIORITY_ORDER } from "../lib/colors";

function toBarData(counts: Record<string, number>, order: [string, string][]): BarDatum[] {
  return order.map(([key, color]) => ({
    label: key.replaceAll("_", " "),
    value: counts[key] ?? 0,
    color,
  }));
}

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardSummary()
      .then(setSummary)
      .catch(() => setError("Could not load dashboard data."));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />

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
