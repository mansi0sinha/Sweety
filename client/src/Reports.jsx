import { useEffect, useState } from "react";
import { localDateValue, readingDateValue, READING_SLOTS } from "./ReadingForm.jsx";

const slotLabels = Object.fromEntries(READING_SLOTS);
const tabs = [["daily", "Daily"], ["month-to-date", "Month-to-date"], ["previous-month", "Monthly"]];

export default function Reports({ token, onUnauthorized, onAddClick }) {
  const [type, setType] = useState("daily");
  const [date, setDate] = useState(localDateValue());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport(reportType = type, selectedDate = date) {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/reports/${reportType}?date=${encodeURIComponent(selectedDate)}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { onUnauthorized(); return; }
      if (!response.ok) throw new Error(data.message || "Could not load the report.");
      setReport(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadReport(type, date); }, [type]);
  const rangeLabel = report?.range ? `${new Date(`${report.range.startDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} – ${new Date(`${report.range.endDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : "";

  return <section className="reports-view">
    <div className="reports-toolbar"><div className="report-tabs" role="tablist" aria-label="Report type">{tabs.map(([key, label]) => <button type="button" role="tab" aria-selected={type === key} className={type === key ? "active" : ""} key={key} onClick={() => setType(key)}>{label}</button>)}</div>
      <label className="report-date">Date<input type="date" value={date} max={localDateValue()} onChange={(event) => setDate(event.target.value)} /></label>
      <button className="button button-primary" onClick={() => loadReport() } disabled={loading}>{loading ? "Loading…" : "View report"}</button>
    </div>
    {error && <div className="error-alert" role="alert">{error}</div>}
    {loading && !report ? <div className="empty-report">Loading report…</div> : report && <div className="report-result">
      <div className="report-result-heading"><div><p className="overline">{tabs.find(([key]) => key === report.type)?.[1]?.toUpperCase()} REPORT</p><h2>{rangeLabel}</h2></div><span className="report-range-icon">▦</span></div>
      {report.empty ? <div className="report-empty-state"><span className="empty-illustration">♡</span><h3>No readings for this period yet</h3><p>Add a reading and your summary will show up here.</p><button className="button button-primary" onClick={onAddClick}>Add a reading</button></div> : <>
        <div className="report-stat-grid">{[["Highest", report.statistics.highest], ["Lowest", report.statistics.lowest], ["Average", Number(report.statistics.average).toFixed(1)], ["Number of readings", report.statistics.total]].map(([label, value]) => <article className="report-stat-card" key={label}><span>{label}</span><strong>{value}{label !== "Number of readings" && <small> mg/dL</small>}</strong></article>)}</div>
        {report.type === "daily" && <section className="panel report-readings"><div className="panel-title"><div><p className="overline">DAILY DETAIL</p><h3>Individual readings</h3></div><span>{report.readings.length} total</span></div><div className="table-wrap"><table><thead><tr><th>Reading slot</th><th>Value</th></tr></thead><tbody>{report.readings.map((reading) => <tr key={reading.id}><td>{slotLabels[reading.slot] || reading.slot}</td><td><strong>{Number(reading.value).toLocaleString()} mg/dL</strong></td></tr>)}</tbody></table></div></section>}
      </>}
    </div>}
  </section>;
}
