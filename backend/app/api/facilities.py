from enum import Enum

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi import status as http_status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.database import get_db
from app.dependencies import require_role
from app.schemas.enums import FacilityType
from app.schemas.facilities import FacilityCreate, FacilityListResponse, FacilityOut, FacilityUpdate

router = APIRouter(prefix="/facilities", tags=["facilities"])

# Same write/read split as incidents and patrols — observer is read-only.
WRITE_ROLES = ("admin", "army_hq", "brigade", "battalion")
READ_ROLES = ("admin", "army_hq", "brigade", "battalion", "observer")

FACILITY_SELECT = """
    SELECT f.id, f.name, f.facility_type, f.region_id, r.name AS region_name,
           ST_X(f.location) AS longitude, ST_Y(f.location) AS latitude, f.description
    FROM facilities f
    LEFT JOIN regions r ON r.id = f.region_id
"""


async def _fetch_facility(db: AsyncSession, facility_id: int):
    result = await db.execute(text(f"{FACILITY_SELECT} WHERE f.id = :id"), {"id": facility_id})
    return result.mappings().first()


@router.get("", response_model=FacilityListResponse)
async def list_facilities(
    region_id: int | None = None,
    facility_type: FacilityType | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    conditions = []
    params: dict = {}
    if region_id is not None:
        conditions.append("f.region_id = :region_id")
        params["region_id"] = region_id
    if facility_type is not None:
        conditions.append("f.facility_type = :facility_type")
        params["facility_type"] = facility_type.value

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    total = (
        await db.execute(text(f"SELECT count(*) FROM facilities f {where_clause}"), params)
    ).scalar_one()

    params["limit"] = limit
    params["offset"] = offset
    rows = (
        await db.execute(
            text(f"{FACILITY_SELECT} {where_clause} ORDER BY f.name LIMIT :limit OFFSET :offset"),
            params,
        )
    ).mappings().all()

    return FacilityListResponse(total=total, items=rows)


@router.get("/{facility_id}", response_model=FacilityOut)
async def get_facility(
    facility_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    facility = await _fetch_facility(db, facility_id)
    if facility is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Facility not found")
    return facility


@router.post("", response_model=FacilityOut, status_code=http_status.HTTP_201_CREATED)
async def create_facility(
    payload: FacilityCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    try:
        result = await db.execute(
            text(
                """
                INSERT INTO facilities (name, facility_type, region_id, location, description)
                VALUES (:name, :facility_type, :region_id,
                        ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326), :description)
                RETURNING id
                """
            ),
            {
                "name": payload.name,
                "facility_type": payload.facility_type.value,
                "region_id": payload.region_id,
                "longitude": payload.longitude,
                "latitude": payload.latitude,
                "description": payload.description,
            },
        )
        facility_id = result.scalar_one()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id")

    await log_audit(db, user_id=current_user["id"], action="CREATE_FACILITY", entity_type="facility", entity_id=facility_id)
    await db.commit()

    return await _fetch_facility(db, facility_id)


@router.patch("/{facility_id}", response_model=FacilityOut)
async def update_facility(
    facility_id: int,
    payload: FacilityUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    existing = await _fetch_facility(db, facility_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Facility not found")

    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        return existing

    set_clauses = []
    params: dict = {"id": facility_id}
    for key, value in fields.items():
        if key in ("latitude", "longitude"):
            continue
        set_clauses.append(f"{key} = :{key}")
        params[key] = value.value if isinstance(value, Enum) else value

    if "latitude" in fields or "longitude" in fields:
        set_clauses.append("location = ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)")
        params["longitude"] = fields.get("longitude", existing["longitude"])
        params["latitude"] = fields.get("latitude", existing["latitude"])

    try:
        await db.execute(
            text(f"UPDATE facilities SET {', '.join(set_clauses)} WHERE id = :id"), params
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id")

    details = {k: (v.value if isinstance(v, Enum) else v) for k, v in fields.items()}
    await log_audit(
        db, user_id=current_user["id"], action="UPDATE_FACILITY",
        entity_type="facility", entity_id=facility_id, details=details,
    )
    await db.commit()

    return await _fetch_facility(db, facility_id)


@router.delete("/{facility_id}", status_code=http_status.HTTP_204_NO_CONTENT)
async def delete_facility(
    facility_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role("admin")),
):
    existing = await _fetch_facility(db, facility_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Facility not found")

    await log_audit(db, user_id=current_user["id"], action="DELETE_FACILITY", entity_type="facility", entity_id=facility_id)
    await db.execute(text("DELETE FROM facilities WHERE id = :id"), {"id": facility_id})
    await db.commit()
