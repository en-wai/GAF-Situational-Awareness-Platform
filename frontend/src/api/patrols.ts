import { apiFetch } from "./client";

export type PatrolType = "foot" | "mobile" | "riverine" | "air";
export type PatrolStatus = "planned" | "active" | "completed" | "cancelled";

export const PATROL_TYPES: PatrolType[] = ["foot", "mobile", "riverine", "air"];
export const PATROL_STATUSES: PatrolStatus[] = ["planned", "active", "completed", "cancelled"];

export interface Waypoint {
  id: number;
  sequence: number;
  label: string | null;
  latitude: number;
  longitude: number;
}

export interface WaypointInput {
  sequence: number;
  label?: string | null;
  latitude: number;
  longitude: number;
}

export interface Patrol {
  id: number;
  patrol_code: string;
  patrol_type: PatrolType;
  objective: string;
  team_unit: string;
  region_id: number | null;
  region_name: string | null;
  vehicle: string | null;
  status: PatrolStatus;
  start_time: string;
  end_time: string | null;
  report_summary: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  waypoints: Waypoint[];
}

export interface PatrolListResponse {
  total: number;
  items: Patrol[];
}

export interface PatrolFilters {
  region_id?: number;
  patrol_type?: PatrolType;
  status?: PatrolStatus;
  limit?: number;
  offset?: number;
}

export interface PatrolInput {
  patrol_type: PatrolType;
  objective: string;
  team_unit: string;
  region_id?: number | null;
  vehicle?: string | null;
  status?: PatrolStatus;
  start_time: string;
  end_time?: string | null;
  report_summary?: string | null;
  waypoints?: WaypointInput[];
}

function toQueryString(filters: PatrolFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function listPatrols(filters: PatrolFilters = {}): Promise<PatrolListResponse> {
  return apiFetch<PatrolListResponse>(`/patrols${toQueryString(filters)}`);
}

export function getPatrol(id: number): Promise<Patrol> {
  return apiFetch<Patrol>(`/patrols/${id}`);
}

export function createPatrol(input: PatrolInput): Promise<Patrol> {
  return apiFetch<Patrol>("/patrols", { method: "POST", body: JSON.stringify(input) });
}

export function updatePatrol(id: number, input: Partial<PatrolInput>): Promise<Patrol> {
  return apiFetch<Patrol>(`/patrols/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function deletePatrol(id: number): Promise<void> {
  return apiFetch<void>(`/patrols/${id}`, { method: "DELETE" });
}

export function addWaypoint(patrolId: number, input: WaypointInput): Promise<Waypoint> {
  return apiFetch<Waypoint>(`/patrols/${patrolId}/waypoints`, { method: "POST", body: JSON.stringify(input) });
}

export function deleteWaypoint(patrolId: number, waypointId: number): Promise<void> {
  return apiFetch<void>(`/patrols/${patrolId}/waypoints/${waypointId}`, { method: "DELETE" });
}
