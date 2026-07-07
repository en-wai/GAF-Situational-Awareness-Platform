from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role
from app.schemas.map import MapData, MapFacility, MapIncident, MapPatrol, MapWaypoint

router = APIRouter(prefix="/map", tags=["map"])

# Read-only view of everything the map plots — same role set as the list
# endpoints, including observer.
READ_ROLES = ("admin", "army_hq", "brigade", "battalion", "observer")

# The full dataset is small (tens of rows) so the map loads everything in one
# call and filters/toggles happen client-side against data already in memory,
# rather than a network round trip per filter change (contrast with the
# incidents/patrols/facilities list endpoints, which filter server-side
# because those are meant to scale past what fits comfortably in a browser tab).


@router.get("/data", response_model=MapData)
async def get_map_data(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    incident_rows = (
        await db.execute(
            text(
                """
                SELECT i.id, i.incident_code, i.title, i.incident_type, i.priority, i.status,
                       r.name AS region_name, ST_X(i.location) AS longitude, ST_Y(i.location) AS latitude,
                       i.occurred_at
                FROM incidents i
                JOIN regions r ON r.id = i.region_id
                ORDER BY i.occurred_at DESC
                """
            )
        )
    ).mappings().all()

    patrol_rows = (
        await db.execute(
            text(
                """
                SELECT p.id, p.patrol_code, p.patrol_type, p.status, p.objective, p.team_unit,
                       r.name AS region_name
                FROM patrols p
                LEFT JOIN regions r ON r.id = p.region_id
                ORDER BY p.start_time DESC
                """
            )
        )
    ).mappings().all()

    waypoint_rows = (
        await db.execute(
            text(
                """
                SELECT patrol_id, sequence, label, ST_X(location) AS longitude, ST_Y(location) AS latitude
                FROM patrol_waypoints
                ORDER BY patrol_id, sequence
                """
            )
        )
    ).mappings().all()

    waypoints_by_patrol: dict[int, list] = defaultdict(list)
    for row in waypoint_rows:
        waypoints_by_patrol[row["patrol_id"]].append(
            MapWaypoint(sequence=row["sequence"], label=row["label"], latitude=row["latitude"], longitude=row["longitude"])
        )

    facility_rows = (
        await db.execute(
            text(
                """
                SELECT f.id, f.name, f.facility_type, r.name AS region_name,
                       ST_X(f.location) AS longitude, ST_Y(f.location) AS latitude, f.description
                FROM facilities f
                LEFT JOIN regions r ON r.id = f.region_id
                ORDER BY f.name
                """
            )
        )
    ).mappings().all()

    return MapData(
        incidents=[MapIncident(**row) for row in incident_rows],
        patrols=[MapPatrol(**row, waypoints=waypoints_by_patrol.get(row["id"], [])) for row in patrol_rows],
        facilities=[MapFacility(**row) for row in facility_rows],
    )
