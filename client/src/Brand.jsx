export default function Brand({ light = false }) {
  return <span className={`brand ${light ? "brand-light" : ""}`} aria-label="Sweety">
    <svg className="brand-drop" viewBox="0 0 32 38" aria-hidden="true"><path d="M16 1C12 8 3 17 3 24a13 13 0 0 0 26 0C29 17 20 8 16 1Z" fill="currentColor"/><path d="M10 25c0 3 2 5 5 6" fill="none" stroke="white" strokeLinecap="round" strokeWidth="2" opacity=".8"/></svg>
    <span>Sweety</span>
  </span>;
}
