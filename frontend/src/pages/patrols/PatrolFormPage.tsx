import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createPatrol,
  getPatrol,
  updatePatrol,
  PATROL_STATUSES,
  PATROL_TYPES,
  type PatrolInput,
} from "../../api/patrols";
import { fetchRegions, type Region } from "../../api/regions";
import { AppHeader } from "../../components/AppHeader";
import { fromDatetimeLocal, toDatetimeLocal } from "../../lib/datetimeLocal";

const EMPTY_FORM: PatrolInput = {
  patrol_type: "mobile",
  objective: "",
  team_unit: "",
  region_id: null,
  vehicle: "",
  status: "planned",
  start_time: toDatetimeLocal(new Date().toISOString()),
  end_time: "",
  report_summary: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500";
const labelClass = "mb-1 block text-sm font-medium text-slate-300";

export function PatrolFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [regions, setRegions] = useState<Region[]>([]);
  const [form, setForm] = useState<PatrolInput>(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegions().then(setRegions).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    getPatrol(Number(id))
      .then((patrol) =>
        setForm({
          patrol_type: patrol.patrol_type,
          objective: patrol.objective,
          team_unit: patrol.team_unit,
          region_id: patrol.region_id,
          vehicle: patrol.vehicle ?? "",
          status: patrol.status,
          start_time: toDatetimeLocal(patrol.start_time),
          end_time: patrol.end_time ? toDatetimeLocal(patrol.end_time) : "",
          report_summary: patrol.report_summary ?? "",
        }),
      )
      .catch(() => setError("Could not load this patrol."))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = {
      ...form,
      start_time: fromDatetimeLocal(form.start_time),
      end_time: form.end_time ? fromDatetimeLocal(form.end_time) : null,
    };
    try {
      const patrol = isEdit ? await updatePatrol(Number(id), payload) : await createPatrol(payload);
      navigate(`/patrols/${patrol.id}`);
    } catch {
      setError("Could not save this patrol. Check the fields and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <AppHeader />
        <p className="px-6 py-8 text-sm text-slate-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <h2 className="mb-6 text-lg font-semibold">{isEdit ? "Edit patrol" : "New patrol"}</h2>
        {isEdit && (
          <p className="mb-4 -mt-4 text-sm text-slate-500">
            Waypoints are managed from the patrol's detail page, not here.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Objective</label>
            <input
              required
              className={inputClass}
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Type</label>
              <select
                className={inputClass}
                value={form.patrol_type}
                onChange={(e) => setForm({ ...form, patrol_type: e.target.value as PatrolInput["patrol_type"] })}
              >
                {PATROL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Region</label>
              <select
                className={inputClass}
                value={form.region_id ?? ""}
                onChange={(e) => setForm({ ...form, region_id: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">No region</option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Team unit</label>
            <input
              required
              className={inputClass}
              value={form.team_unit}
              onChange={(e) => setForm({ ...form, team_unit: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>Vehicle</label>
            <input
              className={inputClass}
              value={form.vehicle ?? ""}
              onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Start time</label>
              <input
                type="datetime-local"
                required
                className={inputClass}
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>End time</label>
              <input
                type="datetime-local"
                className={inputClass}
                value={form.end_time ?? ""}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              />
            </div>
          </div>

          {isEdit && (
            <div>
              <label className={labelClass}>Status</label>
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PatrolInput["status"] })}
              >
                {PATROL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={labelClass}>Report summary</label>
            <textarea
              rows={4}
              className={inputClass}
              value={form.report_summary ?? ""}
              onChange={(e) => setForm({ ...form, report_summary: e.target.value })}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save patrol"}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
