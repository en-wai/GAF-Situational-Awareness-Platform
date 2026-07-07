import { apiFetch } from "./client";

export type IncidentType =
  | "ambush"
  | "ied"
  | "armed_robbery"
  | "civil_unrest"
  | "smuggling"
  | "piracy"
  | "arms_cache"
  | "communal_conflict"
  | "other";

export type Priority = "low" | "medium" | "high" | "critical";
export type IncidentStatus = "open" | "under_review" | "closed";
export type VerificationStatus = "unverified" | "verified" | "false_report";
export type SourceReliability = "A" | "B" | "C" | "D" | "E" | "F";

export const INCIDENT_TYPES: IncidentType[] = [
  "ambush",
  "ied",
  "armed_robbery",
  "civil_unrest",
  "smuggling",
  "piracy",
  "arms_cache",
  "communal_conflict",
  "other",
];
export const PRIORITIES: Priority[] = ["low", "medium", "high", "critical"];
export const INCIDENT_STATUSES: IncidentStatus[] = ["open", "under_review", "closed"];
export const VERIFICATION_STATUSES: VerificationStatus[] = ["unverified", "verified", "false_report"];
export const SOURCE_RELIABILITIES: SourceReliability[] = ["A", "B", "C", "D", "E", "F"];

export interface Incident {
  id: number;
  incident_code: string;
  title: string;
  incident_type: IncidentType;
  priority: Priority;
  occurred_at: string;
  region_id: number;
  region_name: string;
  district: string | null;
  latitude: number;
  longitude: number;
  reporting_unit: string;
  narrative: string | null;
  status: IncidentStatus;
  verification_status: VerificationStatus;
  source_reliability: SourceReliability;
  has_attachments: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentListResponse {
  total: number;
  items: Incident[];
}

export interface IncidentFilters {
  region_id?: number;
  incident_type?: IncidentType;
  priority?: Priority;
  status?: IncidentStatus;
  verification_status?: VerificationStatus;
  limit?: number;
  offset?: number;
}

export interface IncidentInput {
  title: string;
  incident_type: IncidentType;
  priority: Priority;
  occurred_at: string;
  region_id: number;
  district?: string | null;
  latitude: number;
  longitude: number;
  reporting_unit: string;
  narrative?: string | null;
  status?: IncidentStatus;
  verification_status?: VerificationStatus;
  source_reliability?: SourceReliability;
  has_attachments?: boolean;
}

function toQueryString(filters: IncidentFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function listIncidents(filters: IncidentFilters = {}): Promise<IncidentListResponse> {
  return apiFetch<IncidentListResponse>(`/incidents${toQueryString(filters)}`);
}

export function getIncident(id: number): Promise<Incident> {
  return apiFetch<Incident>(`/incidents/${id}`);
}

export function createIncident(input: IncidentInput): Promise<Incident> {
  return apiFetch<Incident>("/incidents", { method: "POST", body: JSON.stringify(input) });
}

export function updateIncident(id: number, input: Partial<IncidentInput>): Promise<Incident> {
  return apiFetch<Incident>(`/incidents/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function deleteIncident(id: number): Promise<void> {
  return apiFetch<void>(`/incidents/${id}`, { method: "DELETE" });
}
