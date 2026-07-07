import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteIncident, getIncident, type Incident } from "../../api/incidents";
import { useAuth } from "../../auth/AuthContext";
import { AppHeader } from "../../components/AppHeader";
import { Badge } from "../../components/Badge";
import { INCIDENT_STATUS_COLORS, PRIORITY_COLORS } from "../../lib/colors";
import { canDelete, canWrite } from "../../lib/roles";

function Field({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-200">{value}</dd>
    </div>
  );
}

export function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    getIncident(Number(id))
      .then(setIncident)
      .catch(() => setError("Could not load this incident."));
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIncident(Number(id));
      navigate("/incidents");
    } catch {
      setError("Could not delete this incident.");
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link to="/incidents" className="text-sm text-slate-400 hover:text-slate-200">
          ← Back to incidents
        </Link>

        {error && (
          <div className="mt-4 rounded-lg border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {!error && !incident && <p className="mt-4 text-sm text-slate-500">Loading…</p>}

        {incident && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-500">{incident.incident_code}</p>
                <h2 className="mt-1 text-xl font-semibold">{incident.title}</h2>
              </div>
              <div className="flex gap-2">
                <Badge label={incident.priority} color={PRIORITY_COLORS[incident.priority]} />
                <Badge label={incident.status} color={INCIDENT_STATUS_COLORS[incident.status]} />
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4">
              <Field label="Type" value={incident.incident_type.replaceAll("_", " ")} />
              <Field label="Region" value={incident.region_name} />
              <Field label="District" value={incident.district} />
              <Field label="Occurred at" value={new Date(incident.occurred_at).toLocaleString()} />
              <Field label="Reporting unit" value={incident.reporting_unit} />
              <Field label="Verification" value={incident.verification_status.replaceAll("_", " ")} />
              <Field label="Source reliability" value={incident.source_reliability} />
              <Field label="Coordinates" value={`${incident.latitude}, ${incident.longitude}`} />
            </dl>

            {incident.narrative && (
              <div className="mt-6">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Narrative</dt>
                <dd className="mt-1 text-sm text-slate-200">{incident.narrative}</dd>
              </div>
            )}

            <div className="mt-8 flex gap-3">
              {canWrite(user?.role) && (
                <Link
                  to={`/incidents/${incident.id}/edit`}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
                >
                  Edit
                </Link>
              )}
              {canDelete(user?.role) &&
                (confirmingDelete ? (
                  <>
                    <button
                      onClick={handleDelete}
                      disabled={deleting}
                      className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
                    >
                      {deleting ? "Deleting…" : "Confirm delete"}
                    </button>
                    <button
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setConfirmingDelete(true)}
                    className="rounded-lg border border-red-900/50 px-4 py-2 text-sm text-red-400 hover:bg-red-950/50"
                  >
                    Delete
                  </button>
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
