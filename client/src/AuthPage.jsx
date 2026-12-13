import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Brand from "./Brand.jsx";

export default function AuthPage({ mode, onAuth }) {
  const isSignup = mode === "signup";
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError("");
    try { await onAuth(mode, fields); }
    catch (err) { setError(err.message || "Could not sign in."); }
    finally { setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-frame">
      <aside className="auth-story">
        <Brand light />
        <div className="auth-story-copy"><p className="overline">A LITTLE MORE CLARITY</p><h1>{isSignup ? "Start your glucose diary." : "Welcome back."}</h1><p>Keep your daily readings together and notice your patterns over time.</p></div>
        <div className="sample-report"><div className="sample-report-head"><span>Today’s overview</span><span className="sample-tag">EXAMPLE</span></div><div className="sample-average"><strong>128</strong><span>mg/dL average</span></div><div className="sample-slots"><span>Morning <b>112</b></span><span>After breakfast <b>146</b></span><span>After lunch <b>132</b></span><span>After dinner <b>—</b></span></div></div>
        <p className="story-note">A simple record, built around your day.</p>
      </aside>
      <section className="auth-content">
        <div className="auth-switch"><NavLink to="/login" className={({ isActive }) => isActive ? "selected" : ""}>Log in</NavLink><NavLink to="/signup" className={({ isActive }) => isActive ? "selected" : ""}>Sign up</NavLink></div>
        <div className="auth-heading"><p className="overline">SWEETY ACCOUNT</p><h2>{isSignup ? "Create your account" : "Log in to Sweety"}</h2><p>{isSignup ? "A few details and you’re ready to begin." : "Welcome back. Your diary is waiting."}</p></div>
        <form className="auth-fields" onSubmit={submit}>
          {isSignup && <label>Name<span className="input-with-icon"><span aria-hidden="true">♙</span><input name="name" type="text" autoComplete="name" placeholder="Your name" maxLength="120" required /></span></label>}
          <label>Email<span className="input-with-icon"><span aria-hidden="true">＠</span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></span></label>
          <label>Password<span className="input-with-icon"><span aria-hidden="true">⌑</span><input name="password" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "At least 8 characters" : "Your password"} minLength={isSignup ? 8 : undefined} required /><button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></span></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create account" : "Log in"}</button>
        </form>
        <p className="auth-bottom-link">{isSignup ? "Already have an account?" : "New to Sweety?"} <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>
        <Link className="auth-home-link" to="/">Back to home</Link>
      </section>
    </div>
  </main>;
}
