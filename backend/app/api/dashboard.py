from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role
from app.schemas.dashboard import DashboardSummary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

# Same read-role set as incidents/patrols/facilities — this is a read-only view.
READ_ROLES = ("admin", "army_hq", "brigade", "battalion", "observer")


async def _counts_by(db: AsyncSession, table: str, column: str) -> dict[str, int]:
    result = await db.execute(text(f"SELECT {column}, count(*) FROM {table} GROUP BY {column}"))
    return {row[0]: row[1] for row in result.all()}


@router.get("/summary", response_model=DashboardSummary)
async def get_summary(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_role(*READ_ROLES)),
):
    incidents_by_status = await _counts_by(db, "incidents", "status")
    incidents_by_priority = await _counts_by(db, "incidents", "priority")
    patrols_by_status = await _counts_by(db, "patrols", "status")

    facilities_total = (await db.execute(text("SELECT count(*) FROM facilities"))).scalar_one()

    activity_rows = (
        await db.execute(
            text(
                """
                SELECT a.id, a.action, a.entity_type, a.entity_id, u.username, a.created_at
                FROM audit_log a
                LEFT JOIN users u ON u.id = a.user_id
                ORDER BY a.created_at DESC
                LIMIT 10
                """
            )
        )
    ).mappings().all()

    return DashboardSummary(
        incidents_total=sum(incidents_by_status.values()),
        incidents_by_status=incidents_by_status,
        incidents_by_priority=incidents_by_priority,
        patrols_total=sum(patrols_by_status.values()),
        patrols_by_status=patrols_by_status,
        facilities_total=facilities_total,
        recent_activity=activity_rows,
    )
