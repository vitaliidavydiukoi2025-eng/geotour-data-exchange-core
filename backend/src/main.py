from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.auth import router as auth_router
from src.api.exchange import router as exchange_router
from src.api.health import router as health_router
from src.api.privacy import router as privacy_router
from src.api.tours import router as geo_router
from src.db.session import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="GeoTour Data Exchange",
    description=(
        "Core backend service for GeoTour Data Exchange Platform: "
        "authentication, privacy policy, Haversine tour search, dual-coordinate bookings, "
        "consent management, and audit logs."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health_router)
app.include_router(privacy_router)
app.include_router(auth_router)
app.include_router(exchange_router)
app.include_router(geo_router)


@app.get("/", include_in_schema=False)
async def root():
    """Provide basic welcome payload and key links."""
    return {
        "service": "GeoTour Data Exchange",
        "version": "1.0.0",
        "status": "online",
        "docs_url": "/docs",
        "privacy_policy_url": "/privacy-policy",
    }
