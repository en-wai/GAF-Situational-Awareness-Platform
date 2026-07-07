from fastapi import FastAPI

from app.api import auth, facilities, health, incidents, patrols

app = FastAPI(
    title="GAF Operational Awareness Platform (Demo) API",
    description="Fictional/simulated demo data only — see ARCHITECTURE.md and SECURITY_NOTES.md.",
    version="0.1.0",
)

app.include_router(health.router, tags=["health"])
app.include_router(auth.router)
app.include_router(incidents.router)
app.include_router(patrols.router)
app.include_router(facilities.router)


@app.get("/")
async def root():
    return {"name": "GAF OAP Demo API", "docs": "/docs"}
