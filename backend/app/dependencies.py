from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt import PyJWTError
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

CREDENTIALS_EXCEPTION = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


async def get_current_user(
    token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)
):
    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
    except (PyJWTError, KeyError, ValueError):
        raise CREDENTIALS_EXCEPTION

    result = await db.execute(
        text(
            "SELECT id, username, full_name, role, unit, is_active "
            "FROM users WHERE id = :id"
        ),
        {"id": user_id},
    )
    user = result.mappings().first()
    if user is None or not user["is_active"]:
        raise CREDENTIALS_EXCEPTION
    return user


def require_role(*roles: str):
    """Dependency factory for RBAC — restricts an endpoint to the given roles.
    Reloads the user from the DB on every request (via get_current_user)
    rather than trusting the JWT's claims, so a role change or deactivation
    takes effect immediately instead of only after the token expires.
    """

    async def checker(current_user=Depends(get_current_user)):
        if current_user["role"] not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role for this action",
            )
        return current_user

    return checker
