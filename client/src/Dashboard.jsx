import { localDateValue, readingDateValue, READING_SLOTS } from "./ReadingForm.jsx";

export default function Dashboard({ readings, onEdit }) {
  const today = localDateValue();
  const todayReadings = readings.filter((reading) => readingDateValue(reading.reading_date) === today);
  const average = todayReadings.length ? (todayReadings.reduce((sum, row) => sum + Number(row.value), 0) / todayReadings.length).toFixed(1) : null;
  return <div className="today-layout">
    <section className="today-overview">
      <div className="today-heading"><div><p className="overline">YOUR DAILY OVERVIEW</p><h2>Today’s readings</h2><p>One gentle check-in at a time.</p></div><span className="today-date">{new Date(`${today}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span></div>
      <div className="today-stats"><div><span>Today’s average</span><strong>{average ? <>{average} <small>mg/dL</small></> : "—"}</strong></div><div><span>Readings today</span><strong>{todayReadings.length}<small> / 4</small></strong></div></div>
      <div className="slot-grid">{READING_SLOTS.map(([slot, label]) => {
        const reading = todayReadings.find((item) => item.slot === slot);
        return <article className={`slot-card ${reading ? "recorded" : "not-recorded"}`} key={slot}>
          <span className="slot-card-label">{label}</span>
          {reading ? <><strong className="slot-value">{Number(reading.value).toLocaleString()} <small>mg/dL</small></strong><button className="text-button" onClick={() => onEdit(reading)}>Edit reading</button></> : <span className="not-recorded-label"><i/>Not recorded yet</span>}
        </article>;
      })}</div>
      {!todayReadings.length && <p className="today-nudge">Your readings will appear here when you add them.</p>}
    </section>
  </div>;
}
