
const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// PostgreSQL database connection
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// Test database connection
pool.connect()
    .then(client => {
        console.log("PostgreSQL connected successfully!");
        client.release();
    })
    .catch(err => {
        console.error("Database connection error:", err.message);
    });

// Home route
app.get("/", (req, res) => {
    res.send("Melody Market Food Facilities Web GIS API is running!");
});

// Fetch food facilities from database
app.get("/api/food-facilities", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                id,
                name,
                category,
                latitude,
                longitude,
                ST_AsGeoJSON(geom)::json AS geometry
            FROM food_facilities
            ORDER BY id;
        `);

        const features = result.rows.map(row => ({
            type: "Feature",
            geometry: row.geometry,
            properties: {
                id: row.id,
                name: row.name,
                category: row.category,
                latitude: row.latitude,
                longitude: row.longitude
            }
        }));

        res.json({
            type: "FeatureCollection",
            features: features
        });

    } catch (error) {
        console.error("API Error:", error.message);
        res.status(500).json({
            error: "Unable to fetch food facilities"
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
