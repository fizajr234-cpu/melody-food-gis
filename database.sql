
SELECT
    COUNT(*) AS total_locations,
    COUNT(geom) AS locations_with_geometry,
    COUNT(DISTINCT id) AS unique_ids
FROM food_facilities;
