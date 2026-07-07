import json

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def log_audit(
    db: AsyncSession,
    *,
    user_id: int,
    action: str,
    entity_type: str | None = None,
    entity_id: int | None = None,
    details: dict | None = None,
) -> None:
    """Records an audit_log row in the *same* transaction as the action it
    describes — callers still need to `await db.commit()` afterwards so the
    action and its audit trail are written atomically or not at all.
    """
    await db.execute(
        text(
            "INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) "
            "VALUES (:user_id, :action, :entity_type, :entity_id, CAST(:details AS JSONB))"
        ),
        {
            "user_id": user_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "details": json.dumps(details) if details is not None else None,
        },
    )
