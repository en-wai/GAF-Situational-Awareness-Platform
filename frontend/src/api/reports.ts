import { apiFetch } from "./client";

export interface IncidentSummary {
  id: number;
  incident_code: string;
  title: string;
  incident_type: string;
  priority: string;
  status: string;
  region_name: string;
  occurred_at: string;
}

export interface PatrolSummary {
  id: number;
  patrol_code: string;
  objective: string;
  patrol_type: string;
  status: string;
  team_unit: string;
  region_name: string | null;
  start_time: string;
  end_time: string | null;
  report_summary: string | null;
}

export interface SitrepReport {
  report_date: string;
  new_incidents: IncidentSummary[];
  incidents_by_priority: Record<string, number>;
  active_patrols: PatrolSummary[];
  generated_at: string;
}

export interface WeeklySummaryReport {
  period_start: string;
  period_end: string;
  incidents_total: number;
  incidents_by_type: Record<string, number>;
  incidents_by_priority: Record<string, number>;
  incidents_by_status: Record<string, number>;
  patrols_total: number;
  patrols_by_status: Record<string, number>;
  generated_at: string;
}

export interface PatrolSummaryReport {
  period_start: string;
  period_end: string;
  total: number;
  patrols: PatrolSummary[];
  generated_at: string;
}

export interface HotspotEntry {
  region_id: number;
  region_name: string;
  incident_count: number;
  by_priority: Record<string, number>;
}

export interface HotspotReport {
  period_start: string;
  period_end: string;
  hotspots: HotspotEntry[];
  generated_at: string;
}

function toQueryString(params: Record<string, string | undefined>): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) usp.set(key, value);
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

export function fetchSitrep(reportDate?: string): Promise<SitrepReport> {
  return apiFetch<SitrepReport>(`/reports/sitrep${toQueryString({ report_date: reportDate })}`);
}

export function fetchWeeklySummary(startDate?: string, endDate?: string): Promise<WeeklySummaryReport> {
  return apiFetch<WeeklySummaryReport>(
    `/reports/weekly-summary${toQueryString({ start_date: startDate, end_date: endDate })}`,
  );
}

export function fetchPatrolSummary(startDate?: string, endDate?: string): Promise<PatrolSummaryReport> {
  return apiFetch<PatrolSummaryReport>(
    `/reports/patrol-summary${toQueryString({ start_date: startDate, end_date: endDate })}`,
  );
}

export function fetchHotspots(startDate?: string, endDate?: string): Promise<HotspotReport> {
  return apiFetch<HotspotReport>(`/reports/hotspots${toQueryString({ start_date: startDate, end_date: endDate })}`);
}
