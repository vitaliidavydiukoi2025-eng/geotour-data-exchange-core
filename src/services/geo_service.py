"""Geospatial calculations and tour filtering service using the Haversine formula."""

import math
from typing import Any, Union
from src.models.tour import TourBase, TourWithDistance

# Standard Earth volumetric mean radius in kilometers (per task requirements)
EARTH_RADIUS_KM: float = 6371.0


def calculate_haversine_distance(
    lat1: float,
    lon1: float,
    lat2: float,
    lon2: float,
    decimals: int = 2,
) -> float:
    """Calculate the great-circle (orthodromic) distance between two points on Earth

    using the Haversine formula.

    :param lat1: Latitude of the first point in decimal degrees (-90 to 90)
    :param lon1: Longitude of the first point in decimal degrees (-180 to 180)
    :param lat2: Latitude of the second point in decimal degrees (-90 to 90)
    :param lon2: Longitude of the second point in decimal degrees (-180 to 180)
    :param decimals: Number of decimal places to round the result (default: 2)
    :return: Distance in kilometers
    :raises ValueError: If any coordinate is outside the valid geographic bounds
    """
    if not (-90.0 <= lat1 <= 90.0 and -90.0 <= lat2 <= 90.0):
        raise ValueError(
            f"Latitude values must be between -90 and 90 degrees. Received: lat1={lat1}, lat2={lat2}"
        )
    if not (-180.0 <= lon1 <= 180.0 and -180.0 <= lon2 <= 180.0):
        raise ValueError(
            f"Longitude values must be between -180 and 180 degrees. Received: lon1={lon1}, lon2={lon2}"
        )

    # Convert degrees to radians
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    # Haversine central angle calculation
    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )

    # Numerical safeguard against floating point inaccuracies beyond [0, 1]
    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    distance = EARTH_RADIUS_KM * c
    return round(distance, decimals)


def filter_tours_by_radius(
    user_lat: float,
    user_lon: float,
    radius_km: float,
    tours: list[Union[TourBase, dict[str, Any]]],
    decimals: int = 2,
) -> list[TourWithDistance]:
    """Filter candidate tours by proximity to the user's location within a given radius.

    - Computes orthodromic distance (Haversine) from (user_lat, user_lon) to each tour.
    - Excludes tours where distance > radius_km.
    - Attaches `distance_km` to each result.
    - Sorts the resulting list from nearest to farthest (ascending by distance).

    :param user_lat: Current user latitude
    :param user_lon: Current user longitude
    :param radius_km: Maximum search radius in kilometers (e.g. 5, 10, 25)
    :param tours: Collection of tours (Pydantic models or dicts with lat/lon)
    :param decimals: Precision of calculated distance in km (default: 2)
    :return: Filtered list of TourWithDistance sorted by distance_km ascending
    """
    if radius_km <= 0:
        raise ValueError(f"Radius must be a positive number. Received: {radius_km}")

    results: list[TourWithDistance] = []

    for tour in tours:
        # Support both Pydantic models and dictionaries
        if isinstance(tour, TourBase):
            tour_id = tour.id
            title = tour.title
            t_lat = tour.latitude
            t_lon = tour.longitude
            description = tour.description
            category = tour.category
        elif isinstance(tour, dict):
            tour_id = str(tour.get("id", ""))
            title = str(tour.get("title", ""))
            t_lat = float(tour.get("latitude", tour.get("lat", 0.0)))
            t_lon = float(tour.get("longitude", tour.get("lon", 0.0)))
            description = tour.get("description")
            category = tour.get("category")
        else:
            raise TypeError(f"Unsupported tour item type: {type(tour)}")

        distance = calculate_haversine_distance(
            user_lat, user_lon, t_lat, t_lon, decimals=decimals
        )

        # Filter out tours where distance exceeds search radius (d > R)
        if distance <= radius_km:
            results.append(
                TourWithDistance(
                    id=tour_id,
                    title=title,
                    latitude=t_lat,
                    longitude=t_lon,
                    description=description,
                    category=category,
                    distance_km=distance,
                )
            )

    # Sort results ascending: from closest to farthest
    results.sort(key=lambda item: item.distance_km)

    return results
