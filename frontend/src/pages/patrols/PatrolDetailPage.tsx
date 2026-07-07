import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addWaypoint, deletePatrol, deleteWaypoint, getPatrol, type Patrol, type WaypointInput } from "../../api/patrols";
import { useAuth } from "../../auth/AuthContext";
import { AppHeader } from "../../components/AppHeader";
import { Badge } from "../../components/Badge";
import { PATROL_STATUS_COLORS } from "../../lib/colors";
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

interface WaypointFormState {
  sequence: number;
  label: string;
  // Latitude/longitude are edited as free text, not coerced to Number on
  // every keystroke — a controlled <input type="number"> that re-parses on
  // each change snaps back to 0 the instant the user types a lone "-",
  // since valueAsNumber/parseFloat("-") is NaN, silently eating the sign
  // before the rest of a negative coordinate can be typed. Only parsed to
  // a number at submit time.
  latitudeText: string;
  longitudeText: string;
}

function nextWaypointForm(patrol: Patrol | null): WaypointFormState {
  const nextSequence = (patrol?.waypoints.length ?? 0) + 1;
  return { sequence: nextSequence, label: "", latitudeText: "0", longitudeText: "0" };
}

export function PatrolDetailPage() {
  const { id } = useParams();
  const patrolId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [patrol, setPatrol] = useState<Patrol | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [waypointForm, setWaypointForm] = useState<WaypointFormState>(nextWaypointForm(null));
  const [waypointError, setWaypointError] = useState<string | null>(null);
  const [addingWaypoint, setAddingWaypoint] = useState(false);

  function reload() {
    getPatrol(patrolId)
      .then((p) => {
        setPatrol(p);
        setWaypointForm(nextWaypointForm(p));
      })
      .catch(() => setError("Could not load this patrol."));
  }

  useEffect(reload, [patrolId]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deletePatrol(patrolId);
      navigate("/patrols");
    } catch {
      setError("Could not delete this patrol.");
      setDeleting(false);
    }
  }

  async function handleAddWaypoint(e: FormEvent) {
    e.preventDefault();
    setWaypointError(null);

    const latitude = Number(waypointForm.latitudeText);
    const longitude = Number(waypointForm.longitudeText);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      setWaypointError("Latitude and longitude must be valid numbers.");
      return;
    }

    setAddingWaypoint(true);
    try {
      const input: WaypointInput = { sequence: waypointForm.sequence, label: waypointForm.label, latitude, longitude };
      await addWaypoint(patrolId, input);
      reload();
    } catch {
      setWaypointError("Could not add that waypoint — sequence may already be used.");
    } finally {
      setAddingWaypoint(false);
    }
  }

  async function handleDeleteWaypoint(waypointId: number) {
    try {
      await deleteWaypoint(patrolId, waypointId);
      reload();
    } catch {
      setWaypointError("Could not remove that waypoint.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link to="/patrols" className="text-sm text-slate-400 hover:text-slate-200">
          ← Back to patrols
        </Link>

        {error && (
          <div className="mt-4 rounded-lg border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {!error && !patrol && <p className="mt-4 text-sm text-slate-500">Loading…</p>}

        {patrol && (
          <>
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500">{patrol.patrol_code}</p>
                  <h2 className="mt-1 text-xl font-semibold">{patrol.objective}</h2>
                </div>
                <Badge label={patrol.status} color={PATROL_STATUS_COLORS[patrol.status]} />
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4">
                <Field label="Type" value={patrol.patrol_type} />
                <Field label="Region" value={patrol.region_name} />
                <Field label="Team unit" value={patrol.team_unit} />
                <Field label="Vehicle" value={patrol.vehicle} />
                <Field label="Start time" value={new Date(patrol.start_time).toLocaleString()} />
                <Field label="End time" value={patrol.end_time ? new Date(patrol.end_time).toLocaleString() : null} />
              </dl>

              {patrol.report_summary && (
                <div className="mt-6">
                  <dt className="text-xs uppercase tracking-wide text-slate-500">Report summary</dt>
                  <dd className="mt-1 text-sm text-slate-200">{patrol.report_summary}</dd>
                </div>
              )}

              <div className="mt-8 flex gap-3">
                {canWrite(user?.role) && (
                  <Link
                    to={`/patrols/${patrol.id}/edit`}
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

            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <h3 className="text-sm font-medium text-slate-300">Route waypoints</h3>

              {patrol.waypoints.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No waypoints yet.</p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {patrol.waypoints
                    .slice()
                    .sort((a, b) => a.sequence - b.sequence)
                    .map((wp) => (
                      <li
                        key={wp.id}
                        className="flex items-center justify-between rounded-lg border border-slate-800 px-3 py-2 text-sm"
                      >
                        <span>
                          <span className="text-slate-500">#{wp.sequence}</span>{" "}
                          {wp.label && <span className="text-slate-200">{wp.label}</span>}{" "}
                          <span className="text-slate-500">
                            ({wp.latitude}, {wp.longitude})
                          </span>
                        </span>
                        {canWrite(user?.role) && (
                          <button
                            onClick={() => handleDeleteWaypoint(wp.id)}
                            className="text-xs text-red-400 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                </ol>
              )}

              {canWrite(user?.role) && (
                <form onSubmit={handleAddWaypoint} className="mt-4 grid grid-cols-5 gap-2">
                  <input
                    type="number"
                    placeholder="Seq"
                    required
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                    value={waypointForm.sequence}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setWaypointForm({ ...waypointForm, sequence: Number(e.target.value) })}
                  />
                  <input
                    placeholder="Label"
                    className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                    value={waypointForm.label ?? ""}
                    onChange={(e) => setWaypointForm({ ...waypointForm, label: e.target.value })}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Lat"
                    required
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                    value={waypointForm.latitudeText}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setWaypointForm({ ...waypointForm, latitudeText: e.target.value })}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Lon"
                    required
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                    value={waypointForm.longitudeText}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setWaypointForm({ ...waypointForm, longitudeText: e.target.value })}
                  />
                  <button
                    type="submit"
                    disabled={addingWaypoint}
                    className="col-span-5 mt-1 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                  >
                    {addingWaypoint ? "Adding…" : "Add waypoint"}
                  </button>
                </form>
              )}

              {waypointError && <p className="mt-3 text-sm text-red-400">{waypointError}</p>}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
