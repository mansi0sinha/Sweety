const pool = require("../config/db");

async function getReadings(req, res) {
    try {
        const result = await pool.query(
            "SELECT id, user_id, reading_date, slot, value, created_at FROM readings ORDER BY reading_date DESC, created_at DESC"
        );

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Failed to fetch readings:", error.message);
        res.status(500).json({ message: "Failed to fetch readings" });
    }
}

module.exports = { getReadings };
