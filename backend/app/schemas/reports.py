from datetime import date, datetime

from pydantic import BaseModel


class IncidentSummary(BaseModel):
    id: int
    incident_code: str
    title: str
    incident_type: str
    priority: str
    status: str
    region_name: str
    occurred_at: datetime


class PatrolSummary(BaseModel):
    id: int
    patrol_code: str
    objective: str
    patrol_type: str
    status: str
    team_unit: str
    region_name: str | None
    start_time: datetime
    end_time: datetime | None
    report_summary: str | None = None


class SitrepReport(BaseModel):
    report_date: date
    new_incidents: list[IncidentSummary]
    incidents_by_priority: dict[str, int]
    active_patrols: list[PatrolSummary]
    generated_at: datetime


class WeeklySummaryReport(BaseModel):
    period_start: date
    period_end: date
    incidents_total: int
    incidents_by_type: dict[str, int]
    incidents_by_priority: dict[str, int]
    incidents_by_status: dict[str, int]
    patrols_total: int
    patrols_by_status: dict[str, int]
    generated_at: datetime


class PatrolSummaryReport(BaseModel):
    period_start: date
    period_end: date
    total: int
    patrols: list[PatrolSummary]
    generated_at: datetime


class HotspotEntry(BaseModel):
    region_id: int
    region_name: str
    incident_count: int
    by_priority: dict[str, int]


class HotspotReport(BaseModel):
    period_start: date
    period_end: date
    hotspots: list[HotspotEntry]
    generated_at: datetime
