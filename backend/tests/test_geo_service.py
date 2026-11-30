"""Unit tests for the Haversine geospatial calculations and tour filtering."""

import unittest
from src.models.tour import TourBase
from src.services.geo_service import (
    EARTH_RADIUS_KM,
    calculate_haversine_distance,
    filter_tours_by_radius,
)


class TestGeoService(unittest.TestCase):
    """Test suite for Haversine distance calculation and radius filtering."""

    def test_earth_radius_constant(self):
        """Verify Earth radius is configured to 6371 km as specified."""
        self.assertEqual(EARTH_RADIUS_KM, 6371.0)

    def test_haversine_same_point(self):
        """Distance between the same coordinates should be zero."""
        dist = calculate_haversine_distance(49.84189, 24.03159, 49.84189, 24.03159)
        self.assertEqual(dist, 0.0)

    def test_haversine_known_meridian_distance(self):
        """Distance for 1 degree of latitude at the Equator is approx 111.19 km."""
        dist = calculate_haversine_distance(0.0, 0.0, 1.0, 0.0)
        self.assertAlmostEqual(dist, 111.19, delta=0.05)

    def test_haversine_known_city_center_segment(self):
        """Test distance on a known city center segment in Lviv:

        - Point A: Lviv City Hall / Rynok Square (49.841893, 24.031588)
        - Point B: Lviv National Opera House (49.844007, 24.026245)
        Expected distance is approx 0.45 km (450 meters).
        """
        rynok_lat, rynok_lon = 49.841893, 24.031588
        opera_lat, opera_lon = 49.844007, 24.026245

        dist = calculate_haversine_distance(rynok_lat, rynok_lon, opera_lat, opera_lon)
        self.assertTrue(0.40 <= dist <= 0.50)
        self.assertEqual(dist, 0.45)

    def test_filter_tours_by_radius_and_sorting(self):
        """Verify that:

        1. Tours with distance > radius are filtered out.
        2. Results contain calculated `distance_km`.
        3. Results are sorted in ascending order (nearest first).
        """
        # User location: Lviv Rynok Square
        user_lat, user_lon = 49.841893, 24.031588

        candidate_tours = [
            TourBase(
                id="tour-airport",
                title="Lviv Airport & Aviation Tour",
                latitude=49.8134,
                longitude=23.9553,  # ~6.30 km
            ),
            TourBase(
                id="tour-opera",
                title="Old Town & Opera House Walk",
                latitude=49.844007,
                longitude=24.026245,  # ~0.45 km
            ),
            TourBase(
                id="tour-castle",
                title="High Castle Panorama Tour",
                latitude=49.848261,
                longitude=24.039233,  # ~0.90 km
            ),
            TourBase(
                id="tour-zhovkva",
                title="Zhovkva Royal City Tour",
                latitude=50.0560,
                longitude=23.9740,  # ~24.1 km
            ),
            TourBase(
                id="tour-kyiv",
                title="Kyiv Historical Center Excursion",
                latitude=50.4501,
                longitude=30.5234,  # ~468 km
            ),
        ]

        # 1. Filter with Radius = 5 km
        filtered_5km = filter_tours_by_radius(
            user_lat, user_lon, radius_km=5.0, tours=candidate_tours
        )
        self.assertEqual(len(filtered_5km), 2)
        # Verify strict ascending sort order
        self.assertEqual(filtered_5km[0].id, "tour-opera")
        self.assertEqual(filtered_5km[0].distance_km, 0.45)
        self.assertEqual(filtered_5km[1].id, "tour-castle")
        self.assertEqual(filtered_5km[1].distance_km, 0.90)

        # 2. Filter with Radius = 10 km
        filtered_10km = filter_tours_by_radius(
            user_lat, user_lon, radius_km=10.0, tours=candidate_tours
        )
        self.assertEqual(len(filtered_10km), 3)
        self.assertEqual(
            [t.id for t in filtered_10km],
            ["tour-opera", "tour-castle", "tour-airport"],
        )
        self.assertLessEqual(filtered_10km[0].distance_km, filtered_10km[1].distance_km)
        self.assertLessEqual(filtered_10km[1].distance_km, filtered_10km[2].distance_km)

        # 3. Filter with Radius = 25 km
        filtered_25km = filter_tours_by_radius(
            user_lat, user_lon, radius_km=25.0, tours=candidate_tours
        )
        self.assertEqual(len(filtered_25km), 4)
        self.assertEqual(
            [t.id for t in filtered_25km],
            ["tour-opera", "tour-castle", "tour-airport", "tour-zhovkva"],
        )
        # Kyiv (~468km) must be strictly excluded
        self.assertNotIn("tour-kyiv", [t.id for t in filtered_25km])

    def test_filter_tours_with_dict_payload(self):
        """Verify compatibility with dictionary structures."""
        user_lat, user_lon = 49.841893, 24.031588

        raw_tours = [
            {"id": "1", "title": "Near", "latitude": 49.8420, "longitude": 24.0320},
            {"id": "2", "title": "Far", "latitude": 51.5074, "longitude": -0.1278},  # London
        ]

        res = filter_tours_by_radius(user_lat, user_lon, radius_km=1.0, tours=raw_tours)
        self.assertEqual(len(res), 1)
        self.assertEqual(res[0].id, "1")
        self.assertLess(res[0].distance_km, 1.0)

    def test_invalid_coordinates_validation(self):
        """Verify that out-of-range coordinates raise ValueError."""
        with self.assertRaises(ValueError):
            calculate_haversine_distance(95.0, 0.0, 0.0, 0.0)

        with self.assertRaises(ValueError):
            calculate_haversine_distance(0.0, 190.0, 0.0, 0.0)

        with self.assertRaises(ValueError):
            filter_tours_by_radius(0.0, 0.0, radius_km=-5.0, tours=[])


if __name__ == "__main__":
    unittest.main()
