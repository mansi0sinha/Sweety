const pool = require("../config/db");
const { isValidDate, todayInAppTimeZone } = require("../utils/readingValidation");

function reportDates(type, selectedDate) {
    if (!isValidDate(selectedDate) || selectedDate > todayInAppTimeZone()) return null;
    if (type === "daily") return { startDate: selectedDate, endDate: selectedDate };
    if (type === "month-to-date") return { startDate: `${selectedDate.slice(0, 7)}-01`, endDate: selectedDate };
    const [year, month] = selectedDate.split("-").map(Number);
    const last = new Date(Date.UTC(year, month - 1, 0));
    const first = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), 1));
    return { startDate: first.toISOString().slice(0, 10), endDate: last.toISOString().slice(0, 10) };
}

async function getReport(req, res, type) {
    const selectedDate = req.query.date || todayInAppTimeZone();
    const range = reportDates(type, selectedDate);
    if (!range) return res.status(400).json({ message: "Choose a valid date that is not in the future." });
    try {
        const result = await pool.query(
            `SELECT id, user_id, reading_date::text AS reading_date, slot, value, created_at,
                    COUNT(*) OVER()::int AS total, MAX(value) OVER() AS highest,
                    MIN(value) OVER() AS lowest, ROUND(AVG(value) OVER()::numeric, 1) AS average
             FROM readings
             WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
             ORDER BY reading_date DESC, created_at DESC, id DESC`,
            [req.user.id, range.startDate, range.endDate]
        );
        const readings = result.rows.map(({ total, highest, lowest, average, ...reading }) => reading);
        const stats = result.rows[0];
        return res.status(200).json({
            type, range, empty: readings.length === 0,
            statistics: stats ? { highest: stats.highest, lowest: stats.lowest, average: Number(stats.average), total: stats.total } : null,
            readings,
        });
    } catch (error) {
        console.error("Failed to load report:", error.message);
        return res.status(500).json({ message: "Could not load this report." });
    }
}

const dailyReport = (req, res) => getReport(req, res, "daily");
const monthToDateReport = (req, res) => getReport(req, res, "month-to-date");
const previousMonthReport = (req, res) => getReport(req, res, "previous-month");

module.exports = { reportDates, dailyReport, monthToDateReport, previousMonthReport };
