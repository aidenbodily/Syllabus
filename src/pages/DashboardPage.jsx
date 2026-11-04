const summaryItems = [
  ['All applications', 0],
  ['Saved', 0],
  ['Applied', 0],
  ['Interviewing', 0],
];

export default function DashboardPage() {
  return (
    <section className="app-view is-visible" id="dashboard" aria-labelledby="page-title">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Application workspace</p>
          <h1 id="page-title">Stay ready for what’s next.</h1>
          <p className="intro-copy">
            Track opportunities, reuse your best answers, and keep every application moving forward.
          </p>
        </div>
        <a className="upload-button quick-action" href="#applications">Add application</a>
      </div>

      <div className="summary-grid" id="summary-grid" aria-live="polite">
        {summaryItems.map(([label, count]) => (
          <div className="summary-card" key={label}>
            <strong>{count}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="dashboard-columns">
        <section className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Upcoming deadlines</h2>
              <p>Applications that need attention soon.</p>
            </div>
            <a className="text-button" href="#applications">View all</a>
          </div>
          <div id="upcoming-list" className="compact-list">
            <p className="empty-inline">No upcoming deadlines yet.</p>
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Your latest workspace updates.</p>
            </div>
          </div>
          <div id="activity-list" className="compact-list">
            <p className="empty-inline">Your recent activity will appear here.</p>
          </div>
        </section>
      </div>
    </section>
  );
}
