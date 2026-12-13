import { READING_SLOTS, readingDateValue } from "./ReadingForm.jsx";

const slotLabels = Object.fromEntries(READING_SLOTS);

export default function ReadingList({ readings, onEdit, onDelete, deletingId }) {
  if (!readings.length) return <div className="empty-state"><span className="empty-icon">○</span><strong>No readings yet</strong><span>Add your first reading to see your history here.</span></div>;

  return <div className="table-wrap"><table>
    <thead><tr><th>Date</th><th>Reading slot</th><th>Glucose</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{readings.map((reading) => <tr key={reading.id}>
      <td>{new Date(`${readingDateValue(reading.reading_date)}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td>
      <td><span className="slot-pill">{slotLabels[reading.slot] || reading.slot}</span></td>
      <td><strong className="reading-number">{Number(reading.value).toLocaleString()}</strong> <span className="unit-label">mg/dL</span></td>
      <td className="row-actions"><button className="text-button" onClick={() => onEdit(reading)}>Edit</button><button className="text-button danger" disabled={deletingId === reading.id} onClick={() => onDelete(reading)}>{deletingId === reading.id ? "Deleting…" : "Delete"}</button></td>
    </tr>)}</tbody>
  </table></div>;
}
