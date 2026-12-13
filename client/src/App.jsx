import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import AuthPage from "./AuthPage.jsx";
import Brand from "./Brand.jsx";
import Dashboard from "./Dashboard.jsx";
import HistoryPage from "./HistoryPage.jsx";
import LandingPage from "./LandingPage.jsx";
import ReadingForm from "./ReadingForm.jsx";
import Reports from "./Reports.jsx";

async function request(path, options = {}, token) {
  const headers = { ...options.headers };
  if (options.body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.message || `Request failed (${response.status})`); error.status = response.status; throw error; }
  return data;
}

export default function App() {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => sessionStorage.getItem("sweety-token"));
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem("sweety-user")); } catch { return null; } });
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(null);

  const signOut = useCallback(() => {
    sessionStorage.removeItem("sweety-token"); sessionStorage.removeItem("sweety-user");
    setToken(null); setUser(null); setReadings([]); setEditing(null); setError("");
    navigate("/login", { replace: true });
  }, [navigate]);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError("");
    try { setReadings(await request("/api/readings", {}, token)); }
    catch (err) { if (err.status === 401) signOut(); else setError(err.message || "Could not load readings."); }
    finally { setLoading(false); }
  }, [token, signOut]);

  useEffect(() => { if (token) refresh(); }, [token, refresh]);

  async function authenticate(mode, fields) {
    const endpoint = mode === "signup" ? "register" : "login";
    const data = await request(`/api/auth/${endpoint}`, { method: "POST", body: JSON.stringify(fields) });
    sessionStorage.setItem("sweety-token", data.token); sessionStorage.setItem("sweety-user", JSON.stringify(data.user));
    setToken(data.token); setUser(data.user); setError(""); setSuccess(""); navigate("/today", { replace: true });
  }

  async function saveReading(payload, selectedEditing = editing) {
    setSaving(true); setError(""); setSuccess("");
    try {
      const path = selectedEditing ? `/api/readings/${selectedEditing.id}` : "/api/readings";
      await request(path, { method: selectedEditing ? "PUT" : "POST", body: JSON.stringify(payload) }, token);
      setEditing(null); setSuccess(selectedEditing ? "Reading updated." : "Reading added."); await refresh(); return true;
    } catch (err) { if (err.status === 401) signOut(); else setError(err.message || "Could not save this reading."); return false; }
    finally { setSaving(false); }
  }

  async function deleteReading(reading) {
    if (!window.confirm("Delete this glucose reading? This cannot be undone.")) return;
    setDeletingId(reading.id); setError(""); setSuccess("");
    try { await request(`/api/readings/${reading.id}`, { method: "DELETE" }, token); setSuccess("Reading deleted."); await refresh(); }
    catch (err) { if (err.status === 401) signOut(); else setError(err.message || "Could not delete this reading."); }
    finally { setDeletingId(null); }
  }

  if (!token) return <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<AuthPage mode="login" onAuth={authenticate} />} />
    <Route path="/signup" element={<AuthPage mode="signup" onAuth={authenticate} />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;

  return <Routes>
    <Route path="/" element={<Navigate to="/today" replace />} />
    <Route path="/login" element={<Navigate to="/today" replace />} />
    <Route path="/signup" element={<Navigate to="/today" replace />} />
    <Route path="*" element={<div className="app-shell">
      <header className="topbar"><Link className="brand-link" to="/today"><Brand /></Link><nav className="app-nav"><NavLink to="/today">Today</NavLink><NavLink to="/history">History</NavLink><NavLink to="/reports">Reports</NavLink></nav><div className="profile-chip"><span className="profile-avatar">{user?.name?.charAt(0)?.toUpperCase() || "S"}</span><span>{user?.name || "Account"}</span><button className="logout-button" onClick={signOut}>Log out</button></div></header>
      <main className="app-main">
        {error && <div className="error-alert" role="alert"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
        {success && <div className="success-message" role="status"><span>{success}</span><button onClick={() => setSuccess("")} aria-label="Dismiss success">×</button></div>}
        <Routes>
          <Route path="/today" element={<>
            <section className="page-intro today-page-intro"><div><p className="overline">YOUR DAILY DIARY</p><h1>Today</h1><p>Four moments to check in with yourself.</p></div><span className="today-date">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span></section>
            {loading ? <div className="empty-report">Loading your readings…</div> : <div className="today-layout"><Dashboard readings={readings} onEdit={(reading) => { setEditing(reading); navigate("/history"); }} />
              <section className="panel add-reading-panel"><div className="panel-title"><div><p className="overline">DAILY CHECK-IN</p><h2>Add a reading</h2></div><span className="form-plus">＋</span></div><p className="panel-copy">Save a glucose value for one of today’s four slots.</p><ReadingForm key="today-new" initialValue={null} busy={saving} onSubmit={(payload) => saveReading(payload, null)} existingReadings={readings} /></section>
            </div>}
          </>} />
          <Route path="/history" element={<><section className="page-intro"><p className="overline">YOUR READING DIARY</p><h1>History</h1><p>All your glucose readings, together in one place.</p></section><HistoryPage readings={readings} loading={loading} editing={editing} busy={saving} onEdit={setEditing} onCancel={() => setEditing(null)} onSave={saveReading} onDelete={deleteReading} deletingId={deletingId}/></>} />
          <Route path="/reports" element={<><section className="page-intro"><p className="overline">YOUR TRENDS</p><h1>Reports</h1><p>Review a clear summary of your readings over time.</p></section><Reports token={token} onUnauthorized={signOut} onAddClick={() => navigate("/today")} /></>} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
        <footer className="app-footer">Sweety helps you organize your readings. It does not give medical advice.</footer>
      </main>
    </div>} />
  </Routes>;
}
