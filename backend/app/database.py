from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings

# The schema itself is owned by database/init/*.sql (see DATABASE_SCHEMA.md) —
# this engine only ever reads/writes existing tables, it never creates them.
engine = create_async_engine(settings.async_database_url, pool_pre_ping=True)

async_session = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db():
    async with async_session() as session:
        yield session
