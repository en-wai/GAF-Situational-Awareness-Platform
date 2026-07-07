from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, dashboard, facilities, health, incidents, maps, patrols, regions, reports
from app.config import settings

app = FastAPI(
    title="GAF Operational Awareness Platform (Demo) API",
    description="Fictional/simulated demo data only — see ARCHITECTURE.md and SECURITY_NOTES.md.",
    version="0.1.0",
)

# The frontend (Lesson 9) runs on a different port, which browsers treat as
# a different origin — without this, every fetch from the frontend to the
# API fails silently with "TypeError: Failed to fetch" and no server-side
# log line, since the browser blocks it before the response is readable.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(auth.router)
app.include_router(incidents.router)
app.include_router(patrols.router)
app.include_router(facilities.router)
app.include_router(dashboard.router)
app.include_router(maps.router)
app.include_router(regions.router)
app.include_router(reports.router)


@app.get("/")
async def root():
    return {"name": "GAF OAP Demo API", "docs": "/docs"}
