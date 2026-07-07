import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createIncident,
  getIncident,
  updateIncident,
  INCIDENT_STATUSES,
  INCIDENT_TYPES,
  PRIORITIES,
  SOURCE_RELIABILITIES,
  VERIFICATION_STATUSES,
  type IncidentInput,
} from "../../api/incidents";
import { fetchRegions, type Region } from "../../api/regions";
import { AppHeader } from "../../components/AppHeader";
import { fromDatetimeLocal, toDatetimeLocal } from "../../lib/datetimeLocal";

const EMPTY_FORM: IncidentInput = {
  title: "",
  incident_type: "other",
  priority: "medium",
  occurred_at: toDatetimeLocal(new Date().toISOString()),
  region_id: 0,
  district: "",
  latitude: 0,
  longitude: 0,
  reporting_unit: "",
  narrative: "",
  status: "open",
  verification_status: "unverified",
  source_reliability: "C",
  has_attachments: false,
};

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500";
const labelClass = "mb-1 block text-sm font-medium text-slate-300";

export function IncidentFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [regions, setRegions] = useState<Region[]>([]);
  const [form, setForm] = useState<IncidentInput>(EMPTY_FORM);
  // Latitude/longitude are edited as free text, not coerced to Number on
  // every keystroke — see the identical note in PatrolDetailPage.tsx: a
  // controlled number input that re-parses on each change snaps back to 0
  // the instant the user types a lone "-", eating the sign before the rest
  // of a negative coordinate can be typed. Only parsed at submit time.
  const [latitudeText, setLatitudeText] = useState(String(EMPTY_FORM.latitude));
  const [longitudeText, setLongitudeText] = useState(String(EMPTY_FORM.longitude));
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegions().then(setRegions).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    getIncident(Number(id))
      .then((incident) => {
        setForm({
          title: incident.title,
          incident_type: incident.incident_type,
          priority: incident.priority,
          occurred_at: toDatetimeLocal(incident.occurred_at),
          region_id: incident.region_id,
          district: incident.district ?? "",
          latitude: incident.latitude,
          longitude: incident.longitude,
          reporting_unit: incident.reporting_unit,
          narrative: incident.narrative ?? "",
          status: incident.status,
          verification_status: incident.verification_status,
          source_reliability: incident.source_reliability,
          has_attachments: incident.has_attachments,
        });
        setLatitudeText(String(incident.latitude));
        setLongitudeText(String(incident.longitude));
      })
      .catch(() => setError("Could not load this incident."))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const latitude = Number(latitudeText);
    const longitude = Number(longitudeText);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      setError("Latitude and longitude must be valid numbers.");
      return;
    }

    setSubmitting(true);
    const payload = { ...form, latitude, longitude, occurred_at: fromDatetimeLocal(form.occurred_at) };
    try {
      const incident = isEdit ? await updateIncident(Number(id), payload) : await createIncident(payload);
      navigate(`/incidents/${incident.id}`);
    } catch {
      setError("Could not save this incident. Check the fields and try again.");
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
        <h2 className="mb-6 text-lg font-semibold">{isEdit ? "Edit incident" : "New incident"}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Title</label>
            <input
              required
              className={inputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Type</label>
              <select
                className={inputClass}
                value={form.incident_type}
                onChange={(e) => setForm({ ...form, incident_type: e.target.value as IncidentInput["incident_type"] })}
              >
                {INCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select
                className={inputClass}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as IncidentInput["priority"] })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Occurred at</label>
              <input
                type="datetime-local"
                required
                className={inputClass}
                value={form.occurred_at}
                onChange={(e) => setForm({ ...form, occurred_at: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Region</label>
              <select
                required
                className={inputClass}
                value={form.region_id || ""}
                onChange={(e) => setForm({ ...form, region_id: Number(e.target.value) })}
              >
                <option value="" disabled>
                  Select a region
                </option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>District</label>
            <input
              className={inputClass}
              value={form.district ?? ""}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Latitude</label>
              <input
                type="text"
                inputMode="decimal"
                required
                className={inputClass}
                value={latitudeText}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setLatitudeText(e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass}>Longitude</label>
              <input
                type="text"
                inputMode="decimal"
                required
                className={inputClass}
                value={longitudeText}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setLongitudeText(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Reporting unit</label>
            <input
              required
              className={inputClass}
              value={form.reporting_unit}
              onChange={(e) => setForm({ ...form, reporting_unit: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>Narrative</label>
            <textarea
              rows={4}
              className={inputClass}
              value={form.narrative ?? ""}
              onChange={(e) => setForm({ ...form, narrative: e.target.value })}
            />
          </div>

          {isEdit && (
            <div>
              <label className={labelClass}>Status</label>
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as IncidentInput["status"] })}
              >
                {INCIDENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Verification</label>
              <select
                className={inputClass}
                value={form.verification_status}
                onChange={(e) =>
                  setForm({ ...form, verification_status: e.target.value as IncidentInput["verification_status"] })
                }
              >
                {VERIFICATION_STATUSES.map((v) => (
                  <option key={v} value={v}>
                    {v.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Source reliability</label>
              <select
                className={inputClass}
                value={form.source_reliability}
                onChange={(e) =>
                  setForm({ ...form, source_reliability: e.target.value as IncidentInput["source_reliability"] })
                }
              >
                {SOURCE_RELIABILITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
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
              {submitting ? "Saving…" : "Save incident"}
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
