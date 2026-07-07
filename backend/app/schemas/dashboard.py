from datetime import datetime

from pydantic import BaseModel


class ActivityItem(BaseModel):
    id: int
    action: str
    entity_type: str | None
    entity_id: int | None
    username: str | None
    created_at: datetime


class DashboardSummary(BaseModel):
    incidents_total: int
    incidents_by_status: dict[str, int]
    incidents_by_priority: dict[str, int]
    patrols_total: int
    patrols_by_status: dict[str, int]
    facilities_total: int
    recent_activity: list[ActivityItem]
