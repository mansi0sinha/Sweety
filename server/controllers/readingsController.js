const pool = require("../config/db");
const { duplicateSlotMessage, validateReading } = require("../utils/readingValidation");

async function getReadings(req, res) {
    try {
        const result = await pool.query(
            "SELECT id, user_id, reading_date::text AS reading_date, slot, value, created_at FROM readings WHERE user_id = $1 ORDER BY reading_date DESC, created_at DESC, id DESC",
            [req.user.id]
        );
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error("Failed to fetch readings:", error.message);
        return res.status(500).json({ message: "Could not load readings." });
    }
}

async function createReading(req, res) {
    const reading = validateReading(req.body);
    if (reading.error) return res.status(400).json({ message: reading.error });
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const count = await client.query("SELECT COUNT(*)::int AS total FROM readings WHERE user_id = $1 AND reading_date = $2", [req.user.id, reading.date]);
        if (count.rows[0].total >= 4) {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: "You can add only 4 readings per day." });
        }
        const exists = await client.query("SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3", [req.user.id, reading.date, reading.slot]);
        if (exists.rows.length) {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: duplicateSlotMessage(reading.slot) });
        }
        const result = await client.query(
            "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) RETURNING id, user_id, reading_date::text AS reading_date, slot, value, created_at",
            [req.user.id, reading.date, reading.slot, reading.value]
        );
        await client.query("COMMIT");
        return res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        if (error.code === "23505") return res.status(409).json({ message: duplicateSlotMessage(reading.slot) });
        console.error("Failed to create reading:", error.message);
        return res.status(500).json({ message: "Could not save this reading." });
    } finally {
        client.release();
    }
}

async function updateReading(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Reading ID is invalid." });
    const reading = validateReading(req.body);
    if (reading.error) return res.status(400).json({ message: reading.error });
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const current = await client.query("SELECT id FROM readings WHERE id = $1 AND user_id = $2 FOR UPDATE", [id, req.user.id]);
        if (!current.rows.length) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Reading not found." });
        }
        const duplicate = await client.query("SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4", [req.user.id, reading.date, reading.slot, id]);
        if (duplicate.rows.length) {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: duplicateSlotMessage(reading.slot) });
        }
        const count = await client.query("SELECT COUNT(*)::int AS total FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3", [req.user.id, reading.date, id]);
        if (count.rows[0].total >= 4) {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: "You can add only 4 readings per day." });
        }
        const result = await client.query(
            "UPDATE readings SET reading_date = $1, slot = $2, value = $3 WHERE id = $4 AND user_id = $5 RETURNING id, user_id, reading_date::text AS reading_date, slot, value, created_at",
            [reading.date, reading.slot, reading.value, id, req.user.id]
        );
        await client.query("COMMIT");
        return res.status(200).json(result.rows[0]);
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        if (error.code === "23505") return res.status(409).json({ message: duplicateSlotMessage(reading.slot) });
        console.error("Failed to update reading:", error.message);
        return res.status(500).json({ message: "Could not update this reading." });
    } finally {
        client.release();
    }
}

async function deleteReading(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Reading ID is invalid." });
    try {
        const result = await pool.query("DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id", [id, req.user.id]);
        if (!result.rows.length) return res.status(404).json({ message: "Reading not found." });
        return res.status(200).json({ message: "Reading deleted.", id: result.rows[0].id });
    } catch (error) {
        console.error("Failed to delete reading:", error.message);
        return res.status(500).json({ message: "Could not delete this reading." });
    }
}

module.exports = { getReadings, createReading, updateReading, deleteReading };
