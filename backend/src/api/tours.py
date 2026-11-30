from fastapi import APIRouter, HTTPException, Query, status
from src.models.tour import TourFilterRequest, TourFilterResponse
from src.services.geo_service import calculate_haversine_distance, filter_tours_by_radius

router = APIRouter(prefix="/api/v1/geo", tags=["Geospatial"])


@router.get(
    "/distance",
    summary="Calculate Haversine distance between two coordinates",
    description="Calculates the great-circle orthodromic distance (in km) using the Haversine formula (R = 6371 km).",
)
async def get_distance(
    lat1: float = Query(..., ge=-90.0, le=90.0, description="Latitude of point 1"),
    lon1: float = Query(..., ge=-180.0, le=180.0, description="Longitude of point 1"),
    lat2: float = Query(..., ge=-90.0, le=90.0, description="Latitude of point 2"),
    lon2: float = Query(..., ge=-180.0, le=180.0, description="Longitude of point 2"),
):
    try:
        dist = calculate_haversine_distance(lat1, lon1, lat2, lon2)
        return {
            "lat1": lat1,
            "lon1": lon1,
            "lat2": lat2,
            "lon2": lon2,
            "distance_km": dist,
            "unit": "km",
            "formula": "Haversine",
        }
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        )


@router.post(
    "/filter-tours",
    response_model=TourFilterResponse,
    summary="Filter tours by proximity radius",
    description="Filters out tours outside the specified radius (d > R) and returns remaining tours sorted nearest-first.",
)
async def filter_tours(request: TourFilterRequest) -> TourFilterResponse:
    try:
        filtered = filter_tours_by_radius(
            user_lat=request.user_latitude,
            user_lon=request.user_longitude,
            radius_km=request.radius_km,
            tours=request.tours,
        )
        return TourFilterResponse(
            total_found=len(filtered),
            radius_km=request.radius_km,
            tours=filtered,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        )
