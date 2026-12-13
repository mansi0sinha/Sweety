const express = require("express");
const { getReadings, createReading, updateReading, deleteReading } = require("../controllers/readingsController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", getReadings);
router.post("/", createReading);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);

module.exports = router;
