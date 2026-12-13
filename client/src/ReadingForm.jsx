import { useState } from "react";

export const READING_SLOTS = [
  ["fasting", "Morning (fasting)"],
  ["after_breakfast", "After breakfast"],
  ["after_lunch", "After lunch"],
  ["after_dinner", "After dinner"],
];

export function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function readingDateValue(readingDate) {
  if (readingDate instanceof Date) return localDateValue(readingDate);
  const value = String(readingDate);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? value.slice(0, 10) : localDateValue(parsed);
}

export default function ReadingForm({ initialValue, busy, onSubmit, onCancel, existingReadings = [] }) {
  const [validationError, setValidationError] = useState("");
  const initial = initialValue || { reading_date: localDateValue(), slot: "fasting", value: "" };

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = Number(data.get("value"));
    const date = data.get("reading_date");
    if (!data.get("value")) { setValidationError("Please enter a glucose value."); return; }
    if (!Number.isInteger(value) || value < 40 || value > 600) { setValidationError("Value must be between 40 and 600 mg/dl."); return; }
    if (!date) { setValidationError("Please enter a valid date."); return; }
    if (date > localDateValue()) { setValidationError("Date cannot be in the future."); return; }
    if (!data.get("slot")) { setValidationError("Please select a valid reading slot."); return; }
    const sameDay = existingReadings.filter((reading) => readingDateValue(reading.reading_date) === date && reading.id !== initialValue?.id);
    if (sameDay.length >= 4) { setValidationError("You can add only 4 readings per day."); return; }
    if (sameDay.some((reading) => reading.slot === data.get("slot"))) {
      const label = READING_SLOTS.find(([slot]) => slot === data.get("slot"))?.[1] || data.get("slot");
      setValidationError(`You already have an ${label} reading for this date.`); return;
    }
    setValidationError("");
    const saved = await onSubmit({ reading_date: date, slot: data.get("slot"), value });
    if (saved && !initialValue) event.currentTarget.reset();
  }

  return (
    <form className="reading-form" noValidate onSubmit={handleSubmit}>
      {validationError && <div className="field-error" role="alert">{validationError}</div>}
      <label>Date<input name="reading_date" type="date" max={localDateValue()} defaultValue={readingDateValue(initial.reading_date)} required /></label>
      <label>Reading slot
        <select name="slot" defaultValue={initial.slot} required>
          {READING_SLOTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Glucose <span className="unit-label">mg/dL</span>
        <input name="value" type="number" min="40" max="600" step="1" placeholder="e.g. 105" defaultValue={initial.value ?? ""} required />
      </label>
      <div className="form-actions">
        {onCancel && <button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : initialValue ? "Save changes" : "Add reading"}</button>
      </div>
    </form>
  );
}
