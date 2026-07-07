import { apiFetch } from "./client";

export interface ActivityItem {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  username: string | null;
  created_at: string;
}

export interface DashboardSummary {
  incidents_total: number;
  incidents_by_status: Record<string, number>;
  incidents_by_priority: Record<string, number>;
  patrols_total: number;
  patrols_by_status: Record<string, number>;
  facilities_total: number;
  recent_activity: ActivityItem[];
}

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>("/dashboard/summary");
}
