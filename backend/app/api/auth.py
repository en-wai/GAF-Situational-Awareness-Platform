from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.database import get_db
from app.dependencies import get_current_user
from app.schemas.auth import TokenResponse, UserOut
from app.security import create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)
):
    # Verified with pgcrypto's crypt() in SQL rather than a Python bcrypt lib —
    # reuses the same hashing already set up for seed data (Lesson 3) instead
    # of a second implementation that has to stay in sync with it.
    result = await db.execute(
        text(
            """
            SELECT id, username, role, is_active,
                   (password_hash = crypt(:password, password_hash)) AS password_ok
            FROM users
            WHERE username = :username
            """
        ),
        {"username": form_data.username, "password": form_data.password},
    )
    user = result.mappings().first()

    if user is None or not user["password_ok"] or not user["is_active"]:
        # Failed attempts are audited too (not just successes) — without
        # this, a brute-force or credential-stuffing attempt against this
        # API would leave no trace anywhere. user_id is null when the
        # username itself doesn't match any account.
        await log_audit(
            db,
            user_id=user["id"] if user is not None else None,
            action="LOGIN_FAILURE",
            details={"username": form_data.username},
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(user_id=user["id"], username=user["username"], role=user["role"])

    await log_audit(db, user_id=user["id"], action="LOGIN_SUCCESS")
    await db.commit()

    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserOut)
async def me(current_user=Depends(get_current_user)):
    return current_user
