import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPatrols, PATROL_STATUSES, PATROL_TYPES, type Patrol, type PatrolFilters } from "../../api/patrols";
import { fetchRegions, type Region } from "../../api/regions";
import { useAuth } from "../../auth/AuthContext";
import { AppHeader } from "../../components/AppHeader";
import { Badge } from "../../components/Badge";
import { PATROL_STATUS_COLORS } from "../../lib/colors";
import { canWrite } from "../../lib/roles";

const PAGE_SIZE = 10;

export function PatrolsListPage() {
  const { user } = useAuth();
  const [regions, setRegions] = useState<Region[]>([]);
  const [filters, setFilters] = useState<PatrolFilters>({});
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ total: number; items: Patrol[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegions().then(setRegions).catch(() => {});
  }, []);

  useEffect(() => {
    listPatrols({ ...filters, limit: PAGE_SIZE, offset })
      .then(setData)
      .catch(() => setError("Could not load patrols."));
  }, [filters, offset]);

  function updateFilter<K extends keyof PatrolFilters>(key: K, value: PatrolFilters[K]) {
    setOffset(0);
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Patrols</h2>
          {canWrite(user?.role) && (
            <Link
              to="/patrols/new"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              New patrol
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
            value={filters.patrol_type ?? ""}
            onChange={(e) => updateFilter("patrol_type", e.target.value as PatrolFilters["patrol_type"])}
          >
            <option value="">All types</option>
            {PATROL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            value={filters.status ?? ""}
            onChange={(e) => updateFilter("status", e.target.value as PatrolFilters["status"])}
          >
            <option value="">All statuses</option>
            {PATROL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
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
                  <th className="px-4 py-2">Objective</th>
                  <th className="px-4 py-2">Type</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Team unit</th>
                  <th className="px-4 py-2">Start</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/40">
                {data.items.map((patrol) => (
                  <tr key={patrol.id} className="hover:bg-slate-800/60">
                    <td className="px-4 py-2">
                      <Link to={`/patrols/${patrol.id}`} className="text-emerald-400 hover:underline">
                        {patrol.patrol_code}
                      </Link>
                    </td>
                    <td className="max-w-xs truncate px-4 py-2">{patrol.objective}</td>
                    <td className="px-4 py-2 text-slate-400">{patrol.patrol_type}</td>
                    <td className="px-4 py-2">
                      <Badge label={patrol.status} color={PATROL_STATUS_COLORS[patrol.status]} />
                    </td>
                    <td className="px-4 py-2 text-slate-400">{patrol.team_unit}</td>
                    <td className="px-4 py-2 text-slate-400">{new Date(patrol.start_time).toLocaleDateString()}</td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      No patrols match these filters.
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
