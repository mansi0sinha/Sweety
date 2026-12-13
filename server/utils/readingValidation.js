const SLOTS = ["fasting", "after_breakfast", "after_lunch", "after_dinner"];
const SLOT_LABELS = {
    fasting: "Morning (fasting)",
    after_breakfast: "After breakfast",
    after_lunch: "After lunch",
    after_dinner: "After dinner",
};

function duplicateSlotMessage(slot) {
    return `You already have an ${SLOT_LABELS[slot]} reading for this date.`;
}

function todayInAppTimeZone() {
    const zone = process.env.APP_TIME_ZONE || "Asia/Kolkata";
    return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function validateReading(input) {
    const { reading_date: date, slot, value } = input || {};
    if (value === undefined || value === null || value === "") return { error: "Please enter a glucose value." };
    const glucose = Number(value);
    if (!Number.isInteger(glucose) || glucose < 40 || glucose > 600) return { error: "Value must be between 40 and 600 mg/dl." };
    if (!isValidDate(date)) return { error: "Please enter a valid date." };
    if (date > todayInAppTimeZone()) return { error: "Date cannot be in the future." };
    if (!SLOTS.includes(slot)) return { error: "Please select a valid reading slot." };
    return { value: glucose, date, slot };
}

module.exports = { SLOTS, SLOT_LABELS, duplicateSlotMessage, isValidDate, todayInAppTimeZone, validateReading };
