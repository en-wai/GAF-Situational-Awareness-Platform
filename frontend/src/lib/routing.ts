// Road-following route geometry for patrols, via the public OSRM demo
// routing server (https://router.project-osrm.org). Only "foot" and
// "mobile" patrols follow roads/tracks — "riverine" and "air" patrols
// travel by water or air and should stay as straight lines between
// waypoints.
const OSRM_BASE_URL = "https://router.project-osrm.org/route/v1";
const FETCH_TIMEOUT_MS = 8000;

export interface RoutableWaypoint {
  latitude: number;
  longitude: number;
}

export function isRoadPatrol(patrolType: string): boolean {
  return patrolType === "foot" || patrolType === "mobile";
}

function osrmProfile(patrolType: string): string {
  return patrolType === "foot" ? "foot" : "driving";
}

// Returns [lat, lng] pairs following the road network, or null if routing
// isn't applicable or the lookup failed (caller should fall back to
// straight waypoint-to-waypoint lines).
export async function fetchRoadRoute(
  waypoints: RoutableWaypoint[],
  patrolType: string,
): Promise<[number, number][] | null> {
  if (!isRoadPatrol(patrolType) || waypoints.length < 2) return null;

  const coords = waypoints.map((wp) => `${wp.longitude},${wp.latitude}`).join(";");
  const url = `${OSRM_BASE_URL}/${osrmProfile(patrolType)}/${coords}?overview=full&geometries=geojson`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;

    const data = await response.json();
    const geometry = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(geometry) || geometry.length < 2) return null;

    return geometry.map(([lng, lat]: [number, number]) => [lat, lng]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
