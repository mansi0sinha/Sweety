import ReadingForm from "./ReadingForm.jsx";
import ReadingList from "./ReadingList.jsx";

export default function HistoryPage({ readings, loading, editing, busy, onEdit, onCancel, onSave, onDelete, deletingId }) {
  return <div className="history-view">
    <section className="page-intro"><p className="overline">YOUR READING DIARY</p><h1>History</h1><p>All your glucose readings, together in one place.</p></section>
    {editing && <section className="panel edit-panel"><div className="panel-title"><div><p className="overline">EDIT ENTRY</p><h2>Update reading</h2></div><button className="icon-button" onClick={onCancel} aria-label="Close edit form">×</button></div><ReadingForm key={editing.id} initialValue={editing} busy={busy} onSubmit={onSave} onCancel={onCancel} existingReadings={readings}/></section>}
    <section className="panel history-table-panel"><div className="panel-title"><div><p className="overline">YOUR RECORD</p><h2>All readings</h2></div><span className="count-badge">{readings.length}</span></div>{loading ? <div className="empty-report">Loading your readings…</div> : <ReadingList readings={readings} onEdit={onEdit} onDelete={onDelete} deletingId={deletingId}/>}</section>
  </div>;
}
