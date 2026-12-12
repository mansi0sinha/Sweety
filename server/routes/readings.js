const express = require("express");
const { getReadings, createReading } = require("../controllers/readingsController");

const router = express.Router();

router.get("/", getReadings);
router.post("/", createReading);

module.exports = router;
