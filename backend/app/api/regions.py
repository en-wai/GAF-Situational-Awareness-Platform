from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.schemas.regions import RegionOut

router = APIRouter(prefix="/regions", tags=["regions"])


@router.get("", response_model=list[RegionOut])
async def list_regions(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # Static reference data (Lesson 2/3) available to any authenticated role —
    # every write form needs this list for its region dropdown.
    result = await db.execute(text("SELECT id, name, capital FROM regions ORDER BY name"))
    return result.mappings().all()
