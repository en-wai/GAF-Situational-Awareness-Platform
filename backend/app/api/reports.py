from collections import defaultdict
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role
from app.schemas.reports import (
    HotspotEntry,
    HotspotReport,
    IncidentSummary,
    PatrolSummary,
    PatrolSummaryReport,
    SitrepReport,
    WeeklySummaryReport,
)

router = APIRouter(prefix="/reports", tags=["reports"])

# Read-only, same role set as the list/dashboard/map endpoints.
READ_ROLES = ("admin", "army_hq", "brigade", "battalion", "observer")

INCIDENT_SUMMARY_SELECT = """
    SELECT i.id, i.incident_code, i.title, i.incident_type, i.priority, i.status,
           r.name AS region_name, i.occurred_at
    FROM incidents i
    JOIN regions r ON r.id = i.region_id
"""

PATROL_SUMMARY_SELECT = """
    SELECT p.id, p.patrol_code, p.objective, p.patrol_type, p.status, p.team_unit,
           r.name AS region_name, p.start_time, p.end_time, p.report_summary
    FROM patrols p
    LEFT JOIN regions r ON r.id = p.region_id
"""


async def _incident_date_bounds(db: AsyncSession) -> tuple[date, date]:
    # Report date ranges default to the span of the actual data, not a
    # literal "last N days from today" — this demo's seed incidents are
    # all dated months before the environment's current date, so a naive
    # rolling-window default would show an empty report on first open.
    row = (await db.execute(text("SELECT MIN(occurred_at)::date, MAX(occurred_at)::date FROM incidents"))).one()
    if row[0] is None:
        today = datetime.now(timezone.utc).date()
        return today, today
    return row[0], row[1]


async def _patrol_date_bounds(db: AsyncSession) -> tuple[date, date]:
    row = (await db.execute(text("SELECT MIN(start_time)::date, MAX(start_time)::date FROM patrols"))).one()
    if row[0] is None:
        today = datetime.now(timezone.utc).date()
        return today, today
    return row[0], row[1]


@router.get("/sitrep", response_model=SitrepReport)
async def get_sitrep(
    report_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    if report_date is None:
        _, report_date = await _incident_date_bounds(db)

    new_incidents = (
        await db.execute(
            text(f"{INCIDENT_SUMMARY_SELECT} WHERE i.occurred_at::date = :d ORDER BY i.occurred_at"),
            {"d": report_date},
        )
    ).mappings().all()

    incidents_by_priority: dict[str, int] = defaultdict(int)
    for row in new_incidents:
        incidents_by_priority[row["priority"]] += 1

    active_patrols = (
        await db.execute(text(f"{PATROL_SUMMARY_SELECT} WHERE p.status = 'active' ORDER BY p.start_time"))
    ).mappings().all()

    return SitrepReport(
        report_date=report_date,
        new_incidents=[IncidentSummary(**row) for row in new_incidents],
        incidents_by_priority=dict(incidents_by_priority),
        active_patrols=[PatrolSummary(**row) for row in active_patrols],
        generated_at=datetime.now(timezone.utc),
    )


@router.get("/weekly-summary", response_model=WeeklySummaryReport)
async def get_weekly_summary(
    start_date: date | None = None,
    end_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    if start_date is None or end_date is None:
        default_start, default_end = await _incident_date_bounds(db)
        start_date = start_date or default_start
        end_date = end_date or default_end

    params = {"start": start_date, "end": end_date}

    incident_rows = (
        await db.execute(
            text("SELECT incident_type, priority, status FROM incidents WHERE occurred_at::date BETWEEN :start AND :end"),
            params,
        )
    ).all()

    by_type: dict[str, int] = defaultdict(int)
    by_priority: dict[str, int] = defaultdict(int)
    by_status: dict[str, int] = defaultdict(int)
    for incident_type, priority, status in incident_rows:
        by_type[incident_type] += 1
        by_priority[priority] += 1
        by_status[status] += 1

    patrol_rows = (
        await db.execute(
            text("SELECT status FROM patrols WHERE start_time::date BETWEEN :start AND :end"), params
        )
    ).all()
    patrols_by_status: dict[str, int] = defaultdict(int)
    for (status,) in patrol_rows:
        patrols_by_status[status] += 1

    return WeeklySummaryReport(
        period_start=start_date,
        period_end=end_date,
        incidents_total=len(incident_rows),
        incidents_by_type=dict(by_type),
        incidents_by_priority=dict(by_priority),
        incidents_by_status=dict(by_status),
        patrols_total=len(patrol_rows),
        patrols_by_status=dict(patrols_by_status),
        generated_at=datetime.now(timezone.utc),
    )


@router.get("/patrol-summary", response_model=PatrolSummaryReport)
async def get_patrol_summary(
    start_date: date | None = None,
    end_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    if start_date is None or end_date is None:
        default_start, default_end = await _patrol_date_bounds(db)
        start_date = start_date or default_start
        end_date = end_date or default_end

    rows = (
        await db.execute(
            text(
                f"{PATROL_SUMMARY_SELECT} WHERE p.start_time::date BETWEEN :start AND :end ORDER BY p.start_time DESC"
            ),
            {"start": start_date, "end": end_date},
        )
    ).mappings().all()

    return PatrolSummaryReport(
        period_start=start_date,
        period_end=end_date,
        total=len(rows),
        patrols=[PatrolSummary(**row) for row in rows],
        generated_at=datetime.now(timezone.utc),
    )


@router.get("/hotspots", response_model=HotspotReport)
async def get_hotspots(
    start_date: date | None = None,
    end_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    if start_date is None or end_date is None:
        default_start, default_end = await _incident_date_bounds(db)
        start_date = start_date or default_start
        end_date = end_date or default_end

    rows = (
        await db.execute(
            text(
                """
                SELECT i.region_id, r.name AS region_name, i.priority, count(*) AS n
                FROM incidents i
                JOIN regions r ON r.id = i.region_id
                WHERE i.occurred_at::date BETWEEN :start AND :end
                GROUP BY i.region_id, r.name, i.priority
                """
            ),
            {"start": start_date, "end": end_date},
        )
    ).all()

    by_region: dict[int, dict] = {}
    for region_id, region_name, priority, n in rows:
        entry = by_region.setdefault(region_id, {"region_id": region_id, "region_name": region_name, "by_priority": {}})
        entry["by_priority"][priority] = n

    hotspots = [
        HotspotEntry(
            region_id=entry["region_id"],
            region_name=entry["region_name"],
            incident_count=sum(entry["by_priority"].values()),
            by_priority=entry["by_priority"],
        )
        for entry in by_region.values()
    ]
    hotspots.sort(key=lambda h: h.incident_count, reverse=True)

    return HotspotReport(
        period_start=start_date,
        period_end=end_date,
        hotspots=hotspots,
        generated_at=datetime.now(timezone.utc),
    )
