from datetime import datetime

from pydantic import BaseModel

from app.schemas.enums import PatrolStatus, PatrolType


class WaypointIn(BaseModel):
    sequence: int
    label: str | None = None
    latitude: float
    longitude: float


class WaypointOut(BaseModel):
    id: int
    sequence: int
    label: str | None
    latitude: float
    longitude: float


class PatrolCreate(BaseModel):
    patrol_type: PatrolType
    objective: str
    team_unit: str
    region_id: int | None = None
    vehicle: str | None = None
    status: PatrolStatus = PatrolStatus.planned
    start_time: datetime
    end_time: datetime | None = None
    report_summary: str | None = None
    waypoints: list[WaypointIn] = []


class PatrolUpdate(BaseModel):
    patrol_type: PatrolType | None = None
    objective: str | None = None
    team_unit: str | None = None
    region_id: int | None = None
    vehicle: str | None = None
    status: PatrolStatus | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    report_summary: str | None = None


class PatrolOut(BaseModel):
    id: int
    patrol_code: str
    patrol_type: PatrolType
    objective: str
    team_unit: str
    region_id: int | None
    region_name: str | None
    vehicle: str | None
    status: PatrolStatus
    start_time: datetime
    end_time: datetime | None
    report_summary: str | None
    created_by: int | None
    created_at: datetime
    updated_at: datetime
    waypoints: list[WaypointOut] = []


class PatrolListResponse(BaseModel):
    total: int
    items: list[PatrolOut]
