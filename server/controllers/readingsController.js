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

async function createReading(req, res) {
    const { user_id, reading_date, slot, value } = req.body;
    const validSlots = ["fasting", "before_breakfast", "after_breakfast", "before_lunch", "after_lunch", "before_dinner", "after_dinner", "bedtime"];
    const glucoseValue = Number(value);

    if (user_id == null || reading_date == null || slot == null || value == null ||
        String(user_id).trim() === "" || String(reading_date).trim() === "" || String(slot).trim() === "") {
        return res.status(400).json({ message: "user_id, reading_date, slot, and value are required" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(reading_date)) || Number.isNaN(Date.parse(`${reading_date}T00:00:00Z`))) {
        return res.status(400).json({ message: "reading_date must be a valid YYYY-MM-DD date" });
    }
    if (!validSlots.includes(String(slot).trim().toLowerCase())) {
        return res.status(400).json({ message: "slot is not valid" });
    }
    if (!Number.isInteger(Number(user_id)) || Number(user_id) <= 0 || !Number.isFinite(glucoseValue) || glucoseValue <= 0 || glucoseValue > 2000) {
        return res.status(400).json({ message: "user_id or glucose value is invalid" });
    }

    try {
        const result = await pool.query(
            "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) RETURNING id, user_id, reading_date, slot, value, created_at",
            [Number(user_id), reading_date, String(slot).trim().toLowerCase(), glucoseValue]
        );
        return res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ message: "A reading already exists for this user, date, and slot" });
        }
        if (error.code === "23503") {
            return res.status(400).json({ message: "user_id does not exist" });
        }
        console.error("Failed to create reading:", error.message);
        return res.status(500).json({ message: "Failed to create reading" });
    }
}

async function updateReading(req, res) {
    const id = Number(req.params.id);
    const { user_id, reading_date, slot, value } = req.body;
    const validSlots = ["fasting", "before_breakfast", "after_breakfast", "before_lunch", "after_lunch", "before_dinner", "after_dinner", "bedtime"];
    const glucoseValue = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Reading id must be a positive integer" });
    }
    if (user_id == null || reading_date == null || slot == null || value == null ||
        String(user_id).trim() === "" || String(reading_date).trim() === "" || String(slot).trim() === "") {
        return res.status(400).json({ message: "user_id, reading_date, slot, and value are required" });
    }
    if (!Number.isInteger(Number(user_id)) || Number(user_id) <= 0) {
        return res.status(400).json({ message: "user_id must be a positive integer" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(reading_date)) || Number.isNaN(Date.parse(`${reading_date}T00:00:00Z`))) {
        return res.status(400).json({ message: "reading_date must be a valid YYYY-MM-DD date" });
    }
    if (!validSlots.includes(String(slot).trim().toLowerCase())) {
        return res.status(400).json({ message: "slot is not valid" });
    }
    if (!Number.isFinite(glucoseValue) || glucoseValue <= 0 || glucoseValue > 2000) {
        return res.status(400).json({ message: "value must be greater than 0 and at most 2000" });
    }

    try {
        const result = await pool.query(
            "UPDATE readings SET user_id = $1, reading_date = $2, slot = $3, value = $4 WHERE id = $5 RETURNING id, user_id, reading_date, slot, value, created_at",
            [Number(user_id), reading_date, String(slot).trim().toLowerCase(), glucoseValue, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Reading not found" });
        }
        return res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ message: "A reading already exists for this user, date, and slot" });
        }
        if (error.code === "23503") {
            return res.status(400).json({ message: "user_id does not exist" });
        }
        console.error("Failed to update reading:", error.message);
        return res.status(500).json({ message: "Failed to update reading" });
    }
}

async function deleteReading(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Reading id must be a positive integer" });
    }

    try {
        const result = await pool.query(
            "DELETE FROM readings WHERE id = $1 RETURNING id",
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Reading not found" });
        }
        return res.status(200).json({ message: "Reading deleted", id: result.rows[0].id });
    } catch (error) {
        console.error("Failed to delete reading:", error.message);
        return res.status(500).json({ message: "Failed to delete reading" });
    }
}

module.exports = { getReadings, createReading, updateReading, deleteReading };
