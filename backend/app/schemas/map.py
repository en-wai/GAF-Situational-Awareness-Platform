from datetime import datetime

from pydantic import BaseModel

from app.schemas.enums import FacilityType, IncidentStatus, IncidentType, PatrolStatus, PatrolType, Priority


class MapIncident(BaseModel):
    id: int
    incident_code: str
    title: str
    incident_type: IncidentType
    priority: Priority
    status: IncidentStatus
    region_name: str
    latitude: float
    longitude: float
    occurred_at: datetime


class MapWaypoint(BaseModel):
    sequence: int
    label: str | None
    latitude: float
    longitude: float


class MapPatrol(BaseModel):
    id: int
    patrol_code: str
    patrol_type: PatrolType
    status: PatrolStatus
    objective: str
    team_unit: str
    region_name: str | None
    waypoints: list[MapWaypoint]


class MapFacility(BaseModel):
    id: int
    name: str
    facility_type: FacilityType
    region_name: str | None
    latitude: float
    longitude: float
    description: str | None


class MapData(BaseModel):
    incidents: list[MapIncident]
    patrols: list[MapPatrol]
    facilities: list[MapFacility]
