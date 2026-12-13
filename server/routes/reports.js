const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const { dailyReport, monthToDateReport, previousMonthReport } = require("../controllers/reportsController");

const router = express.Router();
router.use(requireAuth);
router.get("/daily", dailyReport);
router.get("/month-to-date", monthToDateReport);
router.get("/previous-month", previousMonthReport);
module.exports = router;
