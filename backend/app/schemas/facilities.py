from pydantic import BaseModel, model_validator

from app.schemas.enums import FacilityType


class FacilityCreate(BaseModel):
    name: str
    facility_type: FacilityType
    region_id: int | None = None
    latitude: float
    longitude: float
    description: str | None = None


class FacilityUpdate(BaseModel):
    name: str | None = None
    facility_type: FacilityType | None = None
    region_id: int | None = None
    latitude: float | None = None
    longitude: float | None = None
    description: str | None = None

    @model_validator(mode="after")
    def _lat_lon_together(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        return self


class FacilityOut(BaseModel):
    id: int
    name: str
    facility_type: FacilityType
    region_id: int | None
    region_name: str | None
    latitude: float
    longitude: float
    description: str | None


class FacilityListResponse(BaseModel):
    total: int
    items: list[FacilityOut]
