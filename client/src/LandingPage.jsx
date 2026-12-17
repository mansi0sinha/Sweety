import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";

const features = [
  ["◷", "Record readings", "Save a reading at four familiar points in your day."],
  ["▥", "See reports", "Look at daily, month-to-date, and monthly summaries."],
  ["⌑", "Keep it private", "Your diary belongs to your account and stays yours."],
];

export default function LandingPage() {
  return <div className="landing-page">
    <header className="landing-header"><Link to="/" className="brand-link"><Brand /></Link><nav><Link to="/login">Log in</Link><Link className="button button-primary" to="/signup">Get started</Link></nav>
    </header>
    <main>
      <section className="landing-hero"><div className="hero-copy"><p className="overline">A CLEARER DAILY DIARY</p><h1>A clear record of your blood glucose.</h1><p>Record four readings a day, keep them in one place, and review your history when you need it.</p><div className="hero-actions"><Link className="button button-primary" to="/signup">Get started <span>→</span></Link><Link className="button button-secondary" to="/login">Log in</Link></div><p className="hero-note">A thoughtful way to keep track, one reading at a time.</p></div>
        <div className="landing-sample-card"><div className="sample-topline"><div><span className="overline">DAILY SUMMARY</span><h2>Today at a glance</h2></div><span className="sample-date">EXAMPLE</span></div><div className="landing-average"><strong>128</strong><span>mg/dL<br/>average</span></div><div className="sample-reading-list"><div><span><i className="slot-dot dot-blue"/>Morning (fasting)</span><b>112 <small>mg/dL</small></b></div><div><span><i className="slot-dot dot-violet"/>After breakfast</span><b>146 <small>mg/dL</small></b></div><div><span><i className="slot-dot dot-cyan"/>After lunch</span><b>132 <small>mg/dL</small></b></div><div><span><i className="slot-dot dot-slate"/>After dinner</span><b>— <small>mg/dL</small></b></div></div><p className="example-caption">Illustrative example</p></div>
      </section>
      <section className="feature-section"><p className="overline">MADE FOR EVERYDAY TRACKING</p><h2>A simple rhythm for your readings.</h2><div className="feature-grid">{features.map(([icon, title, text]) => <article className="feature-card" key={title}><span className="feature-icon">{icon}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="landing-cta"><div><p className="overline">YOUR DIARY, YOUR PACE</p><h2>Start with today.</h2><p>Make a clear record that’s easy to come back to.</p></div><Link className="button button-light" to="/signup">Create your account <span>→</span></Link></section>
    </main>
    <footer className="landing-footer"><Link to="/" className="brand-link"><Brand /></Link><p>Sweety helps you organize your readings. It does not give medical advice.</p></footer>
  </div>;
}
