/**
 * Shown instantly while a page's server data loads, so navigation feels
 * immediate instead of the old page sitting frozen until the new one is ready.
 */
export default function Loading() {
  return (
    <div className="page-main page-width route-loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="skeleton skeleton-eyebrow" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-text" />
      <div className="skeleton-grid">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    </div>
  );
}
