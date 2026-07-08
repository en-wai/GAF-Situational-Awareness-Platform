import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from "react-leaflet";
import { fetchMapData, type MapData, type MapPatrol } from "../api/map";
import { AppHeader } from "../components/AppHeader";
import { FACILITY_COLOR, PATROL_STATUS_COLORS, PRIORITY_COLORS, PRIORITY_ORDER, PATROL_STATUS_ORDER } from "../lib/colors";
import { fetchRoadRoute } from "../lib/routing";

// Ghana's approximate geographic center — frames the whole country at this
// zoom level given the seed data's spread (Lesson 3) from the coast to the
// northern border regions.
const GHANA_CENTER: [number, number] = [7.9, -1.2];
const DEFAULT_ZOOM = 7;

function allOf(order: [string, string][]): Set<string> {
  return new Set(order.map(([key]) => key));
}

// Renders a patrol's route, snapped to the road network for foot/mobile
// patrols (via OSRM) with a straight-line fallback if the lookup is
// unavailable or inapplicable (e.g. riverine/air patrols, which don't
// follow roads).
function PatrolRoute({ patrol }: { patrol: MapPatrol }) {
  const sortedWaypoints = useMemo(
    () => patrol.waypoints.slice().sort((a, b) => a.sequence - b.sequence),
    [patrol.waypoints],
  );
  const straightLine = useMemo<[number, number][]>(
    () => sortedWaypoints.map((wp) => [wp.latitude, wp.longitude]),
    [sortedWaypoints],
  );

  const [roadRoute, setRoadRoute] = useState<[number, number][] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRoadRoute(null);
    fetchRoadRoute(sortedWaypoints, patrol.patrol_type).then((route) => {
      if (!cancelled) setRoadRoute(route);
    });
    return () => {
      cancelled = true;
    };
  }, [sortedWaypoints, patrol.patrol_type]);

  return (
    <Polyline
      positions={roadRoute ?? straightLine}
      pathOptions={{ color: PATROL_STATUS_COLORS[patrol.status], weight: 3 }}
    >
      <Popup>
        <div className="space-y-0.5">
          <p className="font-semibold">{patrol.patrol_code}</p>
          <p className="text-xs">{patrol.objective}</p>
          <p className="text-xs">
            {patrol.patrol_type} · {patrol.status.replaceAll("_", " ")}
          </p>
          <p className="text-xs text-slate-600">
            {patrol.team_unit} · {patrol.region_name}
          </p>
        </div>
      </Popup>
    </Polyline>
  );
}

export function MapPage() {
  const [data, setData] = useState<MapData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showIncidents, setShowIncidents] = useState(true);
  const [showPatrols, setShowPatrols] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState<Set<string>>(() => allOf(PRIORITY_ORDER));
  const [patrolStatusFilter, setPatrolStatusFilter] = useState<Set<string>>(() => allOf(PATROL_STATUS_ORDER));

  useEffect(() => {
    fetchMapData()
      .then(setData)
      .catch(() => setError("Could not load map data."));
  }, []);

  const visibleIncidents = useMemo(
    () => (data ? data.incidents.filter((i) => priorityFilter.has(i.priority)) : []),
    [data, priorityFilter],
  );

  const visiblePatrols = useMemo(
    () =>
      data
        ? data.patrols.filter((p) => patrolStatusFilter.has(p.status) && p.waypoints.length >= 2)
        : [],
    [data, patrolStatusFilter],
  );

  function toggleInSet(set: Set<string>, key: string, setter: (s: Set<string>) => void) {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setter(next);
  }

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <AppHeader />

      <div className="relative flex-1">
        {error && (
          <div className="absolute inset-x-0 top-0 z-[1000] mx-6 mt-4 rounded-lg border border-red-900/50 bg-red-950/90 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Layer/filter control — doubles as the legend: every toggle carries
            a color swatch, so color identity is never color-alone. */}
        <div className="absolute left-4 top-4 z-[1000] w-56 rounded-xl border border-slate-800 bg-slate-900/95 px-4 py-3 text-sm shadow-xl shadow-black/30">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Layers</h2>
          <label className="flex items-center gap-2 py-1 text-slate-300">
            <input type="checkbox" checked={showIncidents} onChange={(e) => setShowIncidents(e.target.checked)} />
            Incidents
          </label>
          <label className="flex items-center gap-2 py-1 text-slate-300">
            <input type="checkbox" checked={showPatrols} onChange={(e) => setShowPatrols(e.target.checked)} />
            Patrol routes
          </label>
          <label className="flex items-center gap-2 py-1 text-slate-300">
            <input type="checkbox" checked={showFacilities} onChange={(e) => setShowFacilities(e.target.checked)} />
            Facilities
          </label>

          {showIncidents && (
            <>
              <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Incident priority
              </h2>
              {PRIORITY_ORDER.map(([key, color]) => (
                <label key={key} className="flex items-center gap-2 py-1 text-slate-300">
                  <input
                    type="checkbox"
                    checked={priorityFilter.has(key)}
                    onChange={() => toggleInSet(priorityFilter, key, setPriorityFilter)}
                  />
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {key}
                </label>
              ))}
            </>
          )}

          {showPatrols && (
            <>
              <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Patrol status
              </h2>
              {PATROL_STATUS_ORDER.map(([key, color]) => (
                <label key={key} className="flex items-center gap-2 py-1 text-slate-300">
                  <input
                    type="checkbox"
                    checked={patrolStatusFilter.has(key)}
                    onChange={() => toggleInSet(patrolStatusFilter, key, setPatrolStatusFilter)}
                  />
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {key.replaceAll("_", " ")}
                </label>
              ))}
            </>
          )}

          {showFacilities && (
            <div className="mt-4 flex items-center gap-2 text-slate-300">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: FACILITY_COLOR }} />
              Facilities
            </div>
          )}
        </div>

        <MapContainer
          center={GHANA_CENTER}
          zoom={DEFAULT_ZOOM}
          fadeAnimation={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {showIncidents &&
            visibleIncidents.map((incident) => (
              <CircleMarker
                key={`incident-${incident.id}`}
                center={[incident.latitude, incident.longitude]}
                radius={7}
                pathOptions={{
                  color: "#020617",
                  weight: 1.5,
                  fillColor: PRIORITY_COLORS[incident.priority],
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="space-y-0.5">
                    <p className="font-semibold">{incident.title}</p>
                    <p className="text-xs text-slate-600">{incident.incident_code}</p>
                    <p className="text-xs">
                      {incident.incident_type.replaceAll("_", " ")} · {incident.priority} priority ·{" "}
                      {incident.status.replaceAll("_", " ")}
                    </p>
                    <p className="text-xs text-slate-600">{incident.region_name}</p>
                    <p className="text-xs text-slate-600">{new Date(incident.occurred_at).toLocaleString()}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {showPatrols && visiblePatrols.map((patrol) => <PatrolRoute key={`patrol-${patrol.id}`} patrol={patrol} />)}

          {showFacilities &&
            data?.facilities.map((facility) => (
              <CircleMarker
                key={`facility-${facility.id}`}
                center={[facility.latitude, facility.longitude]}
                radius={6}
                pathOptions={{ color: "#020617", weight: 1.5, fillColor: FACILITY_COLOR, fillOpacity: 0.9 }}
              >
                <Popup>
                  <div className="space-y-0.5">
                    <p className="font-semibold">{facility.name}</p>
                    <p className="text-xs">{facility.facility_type.replaceAll("_", " ")}</p>
                    <p className="text-xs text-slate-600">{facility.region_name}</p>
                    {facility.description && <p className="text-xs text-slate-600">{facility.description}</p>}
                  </div>
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>
      </div>
    </div>
  );
}
