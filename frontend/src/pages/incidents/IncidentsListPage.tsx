import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  INCIDENT_STATUSES,
  INCIDENT_TYPES,
  PRIORITIES,
  listIncidents,
  type Incident,
  type IncidentFilters,
} from "../../api/incidents";
import { fetchRegions, type Region } from "../../api/regions";
import { AppHeader } from "../../components/AppHeader";
import { Badge } from "../../components/Badge";
import { useAuth } from "../../auth/AuthContext";
import { INCIDENT_STATUS_COLORS, PRIORITY_COLORS } from "../../lib/colors";
import { canWrite } from "../../lib/roles";

const PAGE_SIZE = 10;

export function IncidentsListPage() {
  const { user } = useAuth();
  const [regions, setRegions] = useState<Region[]>([]);
  const [filters, setFilters] = useState<IncidentFilters>({});
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ total: number; items: Incident[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegions().then(setRegions).catch(() => {});
  }, []);

  useEffect(() => {
    listIncidents({ ...filters, limit: PAGE_SIZE, offset })
      .then(setData)
      .catch(() => setError("Could not load incidents."));
  }, [filters, offset]);

  function updateFilter<K extends keyof IncidentFilters>(key: K, value: IncidentFilters[K]) {
    setOffset(0);
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Incidents</h2>
          {canWrite(user?.role) && (
            <Link
              to="/incidents/new"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              New incident
            </Link>
          )}
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            value={filters.region_id ?? ""}
            onChange={(e) => updateFilter("region_id", e.target.value ? Number(e.target.value) : undefined)}
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            value={filters.incident_type ?? ""}
            onChange={(e) => updateFilter("incident_type", e.target.value as IncidentFilters["incident_type"])}
          >
            <option value="">All types</option>
            {INCIDENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            value={filters.priority ?? ""}
            onChange={(e) => updateFilter("priority", e.target.value as IncidentFilters["priority"])}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            value={filters.status ?? ""}
            onChange={(e) => updateFilter("status", e.target.value as IncidentFilters["status"])}
          >
            <option value="">All statuses</option>
            {INCIDENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded-lg border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {!error && !data && <p className="text-sm text-slate-500">Loading…</p>}

        {data && (
          <div className="overflow-hidden rounded-xl border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2">Code</th>
                  <th className="px-4 py-2">Title</th>
                  <th className="px-4 py-2">Priority</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Region</th>
                  <th className="px-4 py-2">Occurred</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/40">
                {data.items.map((incident) => (
                  <tr key={incident.id} className="hover:bg-slate-800/60">
                    <td className="px-4 py-2">
                      <Link to={`/incidents/${incident.id}`} className="text-emerald-400 hover:underline">
                        {incident.incident_code}
                      </Link>
                    </td>
                    <td className="px-4 py-2">{incident.title}</td>
                    <td className="px-4 py-2">
                      <Badge label={incident.priority} color={PRIORITY_COLORS[incident.priority]} />
                    </td>
                    <td className="px-4 py-2">
                      <Badge label={incident.status} color={INCIDENT_STATUS_COLORS[incident.status]} />
                    </td>
                    <td className="px-4 py-2 text-slate-400">{incident.region_name}</td>
                    <td className="px-4 py-2 text-slate-400">
                      {new Date(incident.occurred_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      No incidents match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-sm text-slate-400">
              <span>
                {data.total === 0 ? 0 : offset + 1}–{Math.min(offset + PAGE_SIZE, data.total)} of {data.total}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                  className="rounded-lg border border-slate-700 px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={offset + PAGE_SIZE >= data.total}
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                  className="rounded-lg border border-slate-700 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
