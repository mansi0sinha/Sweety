require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const readingsRouter = require("./routes/readings");
const authRouter = require("./routes/auth");
const reportsRouter = require("./routes/reports");

function createApp() {
    const app = express();
    app.use(cors());
    app.use(express.json());
    app.use("/api/auth", authRouter);
    app.use("/api/readings", readingsRouter);
    app.use("/api/reports", reportsRouter);

    app.get("/api/health", async (req, res) => {
        try {
            const result = await pool.query("SELECT NOW()");

            res.status(200).json({ message: "Sweety API is running!", databaseTime: result.rows[0].now });
        } catch (error) {
            console.error("Database connection failed:", error.message);
            res.status(500).json({ message: "Database connection failed" });
        }
    });

    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
            return res.status(400).json({ message: "Request body must be valid JSON" });
        }
        console.error("Request failed:", error.message);
        return res.status(500).json({ message: "An unexpected server error occurred" });
    });

    return app;
}

const app = createApp();
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = { app, createApp };
