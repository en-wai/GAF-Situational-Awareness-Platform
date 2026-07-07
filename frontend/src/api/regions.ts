import { apiFetch } from "./client";

export interface Region {
  id: number;
  name: string;
  capital: string;
}

export function fetchRegions(): Promise<Region[]> {
  return apiFetch<Region[]>("/regions");
}
