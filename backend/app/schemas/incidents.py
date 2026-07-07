from datetime import datetime

from pydantic import BaseModel, model_validator

from app.schemas.enums import IncidentStatus, IncidentType, Priority, SourceReliability, VerificationStatus


class IncidentCreate(BaseModel):
    title: str
    incident_type: IncidentType
    priority: Priority
    occurred_at: datetime
    region_id: int
    district: str | None = None
    latitude: float
    longitude: float
    reporting_unit: str
    narrative: str | None = None
    verification_status: VerificationStatus = VerificationStatus.unverified
    source_reliability: SourceReliability = SourceReliability.C
    has_attachments: bool = False


class IncidentUpdate(BaseModel):
    title: str | None = None
    incident_type: IncidentType | None = None
    priority: Priority | None = None
    occurred_at: datetime | None = None
    region_id: int | None = None
    district: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    reporting_unit: str | None = None
    narrative: str | None = None
    status: IncidentStatus | None = None
    verification_status: VerificationStatus | None = None
    source_reliability: SourceReliability | None = None
    has_attachments: bool | None = None

    @model_validator(mode="after")
    def _lat_lon_together(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        return self


class IncidentOut(BaseModel):
    id: int
    incident_code: str
    title: str
    incident_type: IncidentType
    priority: Priority
    occurred_at: datetime
    region_id: int
    region_name: str
    district: str | None
    latitude: float
    longitude: float
    reporting_unit: str
    narrative: str | None
    status: IncidentStatus
    verification_status: VerificationStatus
    source_reliability: SourceReliability
    has_attachments: bool
    created_by: int | None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    total: int
    items: list[IncidentOut]
