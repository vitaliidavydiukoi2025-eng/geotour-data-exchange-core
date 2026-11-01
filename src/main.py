from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.health import router as health_router
from src.api.tours import router as geo_router

app = FastAPI(
    title="GeoTour Data Exchange",
    description="Core backend service for GeoTour data exchange, spatial analytics, consent management, and audit logs.",
    version="0.1.0",
)

# Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health_router)
app.include_router(geo_router)


@app.get("/", include_in_schema=False)
async def root():
    """Redirect to docs or provide basic welcome payload."""
    return {
        "service": "GeoTour Data Exchange",
        "version": "0.1.0",
        "status": "online",
        "docs_url": "/docs",
    }
