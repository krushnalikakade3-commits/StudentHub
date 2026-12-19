/**
 * Loading skeleton placeholders matching the Dashboard summary cards and workspace panels.
 */
function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton" aria-busy="true" aria-label="Loading dashboard data">
      <div className="stats-grid">
        {[1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="skeleton-stat-card">
            <div className="skeleton-row">
              <span className="skeleton-line skeleton-w-50" />
              <span className="skeleton-circle" />
            </div>
            <span className="skeleton-line skeleton-value" />
            <span className="skeleton-line skeleton-w-75" />
          </div>
        ))}
      </div>

      <div className="panels-grid">
        {[1, 2, 3, 4].map((panel) => (
          <div key={panel} className="skeleton-panel-card">
            <div className="skeleton-row">
              <span className="skeleton-line skeleton-w-40" />
              <span className="skeleton-line skeleton-w-20" />
            </div>
            <div className="skeleton-list">
              <span className="skeleton-block" />
              <span className="skeleton-block" />
              <span className="skeleton-block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DashboardSkeleton;
