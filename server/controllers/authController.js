const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

function issueToken(userId) {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "12h" });
}

async function register(req, res) {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required." });
    if (name.length > 120) return res.status(400).json({ message: "Name must be 120 characters or fewer." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Enter a valid email address." });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
    if (!process.env.JWT_SECRET) return res.status(500).json({ message: "Authentication is not configured on the server." });

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            await client.query("SELECT pg_advisory_xact_lock(hashtext($1)::bigint)", [email]);
            const duplicate = await client.query("SELECT id FROM users WHERE LOWER(email) = $1", [email]);
            if (duplicate.rows.length) {
                await client.query("ROLLBACK");
                return res.status(409).json({ message: "An account with this email already exists." });
            }
            const result = await client.query(
            "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
            [name, email, passwordHash]
            );
            await client.query("COMMIT");
            const user = result.rows[0];
            return res.status(201).json({ user, token: issueToken(user.id) });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ message: "An account with this email already exists." });
        console.error("Registration failed:", error.message);
        return res.status(500).json({ message: "Could not create your account right now." });
    }
}

async function login(req, res) {
    const body = req.body || {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    if (!process.env.JWT_SECRET) return res.status(500).json({ message: "Authentication is not configured on the server." });

    try {
        const result = await pool.query(
            "SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = $1",
            [email]
        );
        const user = result.rows[0];
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ message: "Email or password is incorrect." });
        }
        return res.status(200).json({
            user: { id: user.id, name: user.name, email: user.email },
            token: issueToken(user.id),
        });
    } catch (error) {
        console.error("Login failed:", error.message);
        return res.status(500).json({ message: "Could not sign in right now." });
    }
}

module.exports = { register, login };
