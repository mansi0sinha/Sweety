const express = require("express");
const { getReadings } = require("../controllers/readingsController");

const router = express.Router();

router.get("/", getReadings);

module.exports = router;
