from datetime import datetime, timezone
from enum import Enum

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi import status as http_status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.database import get_db
from app.dependencies import require_role
from app.schemas.enums import IncidentStatus, IncidentType, Priority, VerificationStatus
from app.schemas.incidents import IncidentCreate, IncidentListResponse, IncidentOut, IncidentUpdate

router = APIRouter(prefix="/incidents", tags=["incidents"])

# Roles allowed to create/edit incidents. `observer` is intentionally
# excluded — that role is read-only by design (see LEARNING_GUIDE.md Lesson 6).
WRITE_ROLES = ("admin", "army_hq", "brigade", "battalion")

INCIDENT_SELECT = """
    SELECT i.id, i.incident_code, i.title, i.incident_type, i.priority, i.occurred_at,
           i.region_id, r.name AS region_name, i.district,
           ST_X(i.location) AS longitude, ST_Y(i.location) AS latitude,
           i.reporting_unit, i.narrative, i.status, i.verification_status,
           i.source_reliability, i.has_attachments, i.created_by, i.created_at, i.updated_at
    FROM incidents i
    JOIN regions r ON r.id = i.region_id
"""


async def _fetch_incident(db: AsyncSession, incident_id: int):
    result = await db.execute(text(f"{INCIDENT_SELECT} WHERE i.id = :id"), {"id": incident_id})
    return result.mappings().first()


async def _next_incident_code(db: AsyncSession) -> str:
    # Single-operator demo: no advisory lock against a concurrent request
    # generating the same code, since this app has no concurrent-writer
    # scenario in practice. A real multi-user system would need one.
    year = datetime.now(timezone.utc).year
    prefix = f"INC-{year}-"
    result = await db.execute(
        text(
            "SELECT incident_code FROM incidents WHERE incident_code LIKE :pattern "
            "ORDER BY incident_code DESC LIMIT 1"
        ),
        {"pattern": f"{prefix}%"},
    )
    last = result.scalar_one_or_none()
    next_n = int(last.split("-")[-1]) + 1 if last else 1
    return f"{prefix}{next_n:04d}"


@router.get("", response_model=IncidentListResponse)
async def list_incidents(
    region_id: int | None = None,
    incident_type: IncidentType | None = None,
    priority: Priority | None = None,
    status: IncidentStatus | None = None,
    verification_status: VerificationStatus | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role("admin", "army_hq", "brigade", "battalion", "observer")),
):
    conditions = []
    params: dict = {}
    if region_id is not None:
        conditions.append("i.region_id = :region_id")
        params["region_id"] = region_id
    if incident_type is not None:
        conditions.append("i.incident_type = :incident_type")
        params["incident_type"] = incident_type.value
    if priority is not None:
        conditions.append("i.priority = :priority")
        params["priority"] = priority.value
    if status is not None:
        conditions.append("i.status = :status")
        params["status"] = status.value
    if verification_status is not None:
        conditions.append("i.verification_status = :verification_status")
        params["verification_status"] = verification_status.value

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    total = (
        await db.execute(text(f"SELECT count(*) FROM incidents i {where_clause}"), params)
    ).scalar_one()

    params["limit"] = limit
    params["offset"] = offset
    rows = (
        await db.execute(
            text(f"{INCIDENT_SELECT} {where_clause} ORDER BY i.occurred_at DESC LIMIT :limit OFFSET :offset"),
            params,
        )
    ).mappings().all()

    return IncidentListResponse(total=total, items=rows)


@router.get("/{incident_id}", response_model=IncidentOut)
async def get_incident(
    incident_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role("admin", "army_hq", "brigade", "battalion", "observer")),
):
    incident = await _fetch_incident(db, incident_id)
    if incident is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Incident not found")
    return incident


@router.post("", response_model=IncidentOut, status_code=http_status.HTTP_201_CREATED)
async def create_incident(
    payload: IncidentCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    code = await _next_incident_code(db)
    params = payload.model_dump()
    params["incident_code"] = code
    params["incident_type"] = payload.incident_type.value
    params["priority"] = payload.priority.value
    params["verification_status"] = payload.verification_status.value
    params["source_reliability"] = payload.source_reliability.value
    params["created_by"] = current_user["id"]

    try:
        result = await db.execute(
            text(
                """
                INSERT INTO incidents (
                    incident_code, title, incident_type, priority, occurred_at,
                    region_id, district, location, reporting_unit, narrative,
                    verification_status, source_reliability, has_attachments, created_by
                ) VALUES (
                    :incident_code, :title, :incident_type, :priority, :occurred_at,
                    :region_id, :district, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326),
                    :reporting_unit, :narrative,
                    :verification_status, :source_reliability, :has_attachments, :created_by
                )
                RETURNING id
                """
            ),
            params,
        )
        incident_id = result.scalar_one()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id")

    await log_audit(db, user_id=current_user["id"], action="CREATE_INCIDENT", entity_type="incident", entity_id=incident_id)
    await db.commit()

    return await _fetch_incident(db, incident_id)


@router.patch("/{incident_id}", response_model=IncidentOut)
async def update_incident(
    incident_id: int,
    payload: IncidentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    existing = await _fetch_incident(db, incident_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Incident not found")

    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        return existing

    set_clauses = []
    params: dict = {"id": incident_id}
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
            text(f"UPDATE incidents SET {', '.join(set_clauses)} WHERE id = :id"), params
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id")

    details = {
        k: (v.value if isinstance(v, Enum) else v.isoformat() if isinstance(v, datetime) else v)
        for k, v in fields.items()
    }
    await log_audit(
        db, user_id=current_user["id"], action="UPDATE_INCIDENT",
        entity_type="incident", entity_id=incident_id, details=details,
    )
    await db.commit()

    return await _fetch_incident(db, incident_id)


@router.delete("/{incident_id}", status_code=http_status.HTTP_204_NO_CONTENT)
async def delete_incident(
    incident_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role("admin")),
):
    existing = await _fetch_incident(db, incident_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Incident not found")

    await log_audit(db, user_id=current_user["id"], action="DELETE_INCIDENT", entity_type="incident", entity_id=incident_id)
    await db.execute(text("DELETE FROM incidents WHERE id = :id"), {"id": incident_id})
    await db.commit()
