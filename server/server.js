require("dotenv").config();
const express = require("express");
const pool = require("./config/db");
const readingsRouter = require("./routes/readings");
const app = express();
app.use(express.json());
app.use("/api/readings", readingsRouter);

app.get("/api/health", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.status(200).json({
            message: "Sweety API is running!",
            databaseTime: result.rows[0].now,
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        res.status(500).json({
            message: "Database connection failed",
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
