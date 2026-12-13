require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { todayInAppTimeZone, SLOTS } = require("../utils/readingValidation");

const DEMO_EMAIL = "demo@sweety.local";
const DEMO_PASSWORD = "SweetyDemo2026!";

async function seed() {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
    const userResult = await pool.query(
        "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash RETURNING id",
        ["Sweety Demo", DEMO_EMAIL, passwordHash]
    );
    const userId = userResult.rows[0].id;
    const today = todayInAppTimeZone();
    const [year, month, day] = today.split("-").map(Number);
    const currentMonthDates = [today];
    if (day > 1) currentMonthDates.push(new Date(Date.UTC(year, month - 1, Math.max(1, day - 3))).toISOString().slice(0, 10));
    const previousMonthEnd = new Date(Date.UTC(year, month - 1, 0));
    const previousMonthDates = [previousMonthEnd.toISOString().slice(0, 10)];
    if (previousMonthEnd.getUTCDate() > 4) previousMonthDates.push(new Date(Date.UTC(previousMonthEnd.getUTCFullYear(), previousMonthEnd.getUTCMonth(), 2)).toISOString().slice(0, 10));

    const entries = [
        [currentMonthDates[0], SLOTS[0], 112], [currentMonthDates[0], SLOTS[1], 148],
        [currentMonthDates[0], SLOTS[2], 136], [currentMonthDates[0], SLOTS[3], 129],
        [currentMonthDates.at(-1), SLOTS[0], 108], [currentMonthDates.at(-1), SLOTS[2], 132],
        [previousMonthDates[0], SLOTS[0], 115], [previousMonthDates[0], SLOTS[1], 151],
        [previousMonthDates.at(-1), SLOTS[2], 139], [previousMonthDates.at(-1), SLOTS[3], 126],
    ];

    for (const [date, slot, value] of entries) {
        await pool.query(
            "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, reading_date, slot) DO UPDATE SET value = EXCLUDED.value",
            [userId, date, slot, value]
        );
    }
    console.log("Seed complete. Demo account: " + DEMO_EMAIL + " / " + DEMO_PASSWORD);
}

seed().catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
}).finally(() => pool.end());
