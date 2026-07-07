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
from app.schemas.enums import PatrolStatus, PatrolType
from app.schemas.patrols import PatrolCreate, PatrolListResponse, PatrolOut, PatrolUpdate, WaypointIn, WaypointOut

router = APIRouter(prefix="/patrols", tags=["patrols"])

# Same write/read split as incidents (Lesson 6) — observer is read-only.
WRITE_ROLES = ("admin", "army_hq", "brigade", "battalion")
READ_ROLES = ("admin", "army_hq", "brigade", "battalion", "observer")

PATROL_SELECT = """
    SELECT p.id, p.patrol_code, p.patrol_type, p.objective, p.team_unit,
           p.region_id, r.name AS region_name, p.vehicle, p.status,
           p.start_time, p.end_time, p.report_summary, p.created_by,
           p.created_at, p.updated_at
    FROM patrols p
    LEFT JOIN regions r ON r.id = p.region_id
"""

WAYPOINT_SELECT = """
    SELECT id, sequence, label, ST_X(location) AS longitude, ST_Y(location) AS latitude
    FROM patrol_waypoints
    WHERE patrol_id = :patrol_id
    ORDER BY sequence
"""


async def _fetch_waypoints(db: AsyncSession, patrol_id: int) -> list:
    result = await db.execute(text(WAYPOINT_SELECT), {"patrol_id": patrol_id})
    return result.mappings().all()


async def _fetch_patrol(db: AsyncSession, patrol_id: int) -> dict | None:
    result = await db.execute(text(f"{PATROL_SELECT} WHERE p.id = :id"), {"id": patrol_id})
    patrol = result.mappings().first()
    if patrol is None:
        return None
    return {**patrol, "waypoints": await _fetch_waypoints(db, patrol_id)}


async def _next_patrol_code(db: AsyncSession) -> str:
    # Same single-operator-demo caveat as incident codes (Lesson 6): no
    # advisory lock against a concurrent duplicate-code race.
    year = datetime.now(timezone.utc).year
    prefix = f"PTL-{year}-"
    result = await db.execute(
        text(
            "SELECT patrol_code FROM patrols WHERE patrol_code LIKE :pattern "
            "ORDER BY patrol_code DESC LIMIT 1"
        ),
        {"pattern": f"{prefix}%"},
    )
    last = result.scalar_one_or_none()
    next_n = int(last.split("-")[-1]) + 1 if last else 1
    return f"{prefix}{next_n:04d}"


@router.get("", response_model=PatrolListResponse)
async def list_patrols(
    region_id: int | None = None,
    patrol_type: PatrolType | None = None,
    status: PatrolStatus | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    conditions = []
    params: dict = {}
    if region_id is not None:
        conditions.append("p.region_id = :region_id")
        params["region_id"] = region_id
    if patrol_type is not None:
        conditions.append("p.patrol_type = :patrol_type")
        params["patrol_type"] = patrol_type.value
    if status is not None:
        conditions.append("p.status = :status")
        params["status"] = status.value

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    total = (
        await db.execute(text(f"SELECT count(*) FROM patrols p {where_clause}"), params)
    ).scalar_one()

    params["limit"] = limit
    params["offset"] = offset
    rows = (
        await db.execute(
            text(f"{PATROL_SELECT} {where_clause} ORDER BY p.start_time DESC LIMIT :limit OFFSET :offset"),
            params,
        )
    ).mappings().all()

    # List view skips the N+1 of fetching every patrol's waypoints —
    # only the detail endpoint returns the full route.
    items = [{**row, "waypoints": []} for row in rows]
    return PatrolListResponse(total=total, items=items)


@router.get("/{patrol_id}", response_model=PatrolOut)
async def get_patrol(
    patrol_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    patrol = await _fetch_patrol(db, patrol_id)
    if patrol is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Patrol not found")
    return patrol


@router.post("", response_model=PatrolOut, status_code=http_status.HTTP_201_CREATED)
async def create_patrol(
    payload: PatrolCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    code = await _next_patrol_code(db)

    try:
        result = await db.execute(
            text(
                """
                INSERT INTO patrols (
                    patrol_code, patrol_type, objective, team_unit, region_id,
                    vehicle, status, start_time, end_time, report_summary, created_by
                ) VALUES (
                    :patrol_code, :patrol_type, :objective, :team_unit, :region_id,
                    :vehicle, :status, :start_time, :end_time, :report_summary, :created_by
                )
                RETURNING id
                """
            ),
            {
                "patrol_code": code,
                "patrol_type": payload.patrol_type.value,
                "objective": payload.objective,
                "team_unit": payload.team_unit,
                "region_id": payload.region_id,
                "vehicle": payload.vehicle,
                "status": payload.status.value,
                "start_time": payload.start_time,
                "end_time": payload.end_time,
                "report_summary": payload.report_summary,
                "created_by": current_user["id"],
            },
        )
        patrol_id = result.scalar_one()

        for wp in payload.waypoints:
            await db.execute(
                text(
                    "INSERT INTO patrol_waypoints (patrol_id, sequence, label, location) "
                    "VALUES (:patrol_id, :sequence, :label, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326))"
                ),
                {
                    "patrol_id": patrol_id,
                    "sequence": wp.sequence,
                    "label": wp.label,
                    "longitude": wp.longitude,
                    "latitude": wp.latitude,
                },
            )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id or duplicate waypoint sequence")

    await log_audit(db, user_id=current_user["id"], action="CREATE_PATROL", entity_type="patrol", entity_id=patrol_id)
    await db.commit()

    return await _fetch_patrol(db, patrol_id)


@router.patch("/{patrol_id}", response_model=PatrolOut)
async def update_patrol(
    patrol_id: int,
    payload: PatrolUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    existing = await _fetch_patrol(db, patrol_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Patrol not found")

    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        return existing

    set_clauses = [f"{key} = :{key}" for key in fields]
    params = {key: (value.value if isinstance(value, Enum) else value) for key, value in fields.items()}
    params["id"] = patrol_id

    try:
        await db.execute(
            text(f"UPDATE patrols SET {', '.join(set_clauses)} WHERE id = :id"), params
        )
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Invalid region_id")

    details = {
        k: (v.value if isinstance(v, Enum) else v.isoformat() if isinstance(v, datetime) else v)
        for k, v in fields.items()
    }
    await log_audit(
        db, user_id=current_user["id"], action="UPDATE_PATROL",
        entity_type="patrol", entity_id=patrol_id, details=details,
    )
    await db.commit()

    return await _fetch_patrol(db, patrol_id)


@router.delete("/{patrol_id}", status_code=http_status.HTTP_204_NO_CONTENT)
async def delete_patrol(
    patrol_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role("admin")),
):
    existing = await _fetch_patrol(db, patrol_id)
    if existing is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Patrol not found")

    # patrol_waypoints has ON DELETE CASCADE (see database/init/02_schema.sql) —
    # no manual cleanup needed here.
    await log_audit(db, user_id=current_user["id"], action="DELETE_PATROL", entity_type="patrol", entity_id=patrol_id)
    await db.execute(text("DELETE FROM patrols WHERE id = :id"), {"id": patrol_id})
    await db.commit()


@router.post("/{patrol_id}/waypoints", response_model=WaypointOut, status_code=http_status.HTTP_201_CREATED)
async def add_waypoint(
    patrol_id: int,
    payload: WaypointIn,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    if await _fetch_patrol(db, patrol_id) is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Patrol not found")

    try:
        result = await db.execute(
            text(
                "INSERT INTO patrol_waypoints (patrol_id, sequence, label, location) "
                "VALUES (:patrol_id, :sequence, :label, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)) "
                "RETURNING id"
            ),
            {
                "patrol_id": patrol_id,
                "sequence": payload.sequence,
                "label": payload.label,
                "longitude": payload.longitude,
                "latitude": payload.latitude,
            },
        )
        waypoint_id = result.scalar_one()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "That sequence number is already used on this patrol")

    await log_audit(
        db, user_id=current_user["id"], action="ADD_WAYPOINT", entity_type="patrol",
        entity_id=patrol_id, details={"waypoint_id": waypoint_id, "sequence": payload.sequence},
    )
    await db.commit()

    return WaypointOut(id=waypoint_id, sequence=payload.sequence, label=payload.label, latitude=payload.latitude, longitude=payload.longitude)


@router.delete("/{patrol_id}/waypoints/{waypoint_id}", status_code=http_status.HTTP_204_NO_CONTENT)
async def delete_waypoint(
    patrol_id: int,
    waypoint_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*WRITE_ROLES)),
):
    result = await db.execute(
        text("SELECT id FROM patrol_waypoints WHERE id = :id AND patrol_id = :patrol_id"),
        {"id": waypoint_id, "patrol_id": patrol_id},
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Waypoint not found on this patrol")

    await log_audit(
        db, user_id=current_user["id"], action="DELETE_WAYPOINT",
        entity_type="patrol", entity_id=patrol_id, details={"waypoint_id": waypoint_id},
    )
    await db.execute(text("DELETE FROM patrol_waypoints WHERE id = :id"), {"id": waypoint_id})
    await db.commit()
