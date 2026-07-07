import { apiFetch } from "./client";

export interface MapIncident {
  id: number;
  incident_code: string;
  title: string;
  incident_type: string;
  priority: "low" | "medium" | "high" | "critical";
  status: string;
  region_name: string;
  latitude: number;
  longitude: number;
  occurred_at: string;
}

export interface MapWaypoint {
  sequence: number;
  label: string | null;
  latitude: number;
  longitude: number;
}

export interface MapPatrol {
  id: number;
  patrol_code: string;
  patrol_type: string;
  status: "planned" | "active" | "completed" | "cancelled";
  objective: string;
  team_unit: string;
  region_name: string | null;
  waypoints: MapWaypoint[];
}

export interface MapFacility {
  id: number;
  name: string;
  facility_type: string;
  region_name: string | null;
  latitude: number;
  longitude: number;
  description: string | null;
}

export interface MapData {
  incidents: MapIncident[];
  patrols: MapPatrol[];
  facilities: MapFacility[];
}

export function fetchMapData(): Promise<MapData> {
  return apiFetch<MapData>("/map/data");
}
