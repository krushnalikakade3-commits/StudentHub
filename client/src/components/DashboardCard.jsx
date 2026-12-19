import './DashboardCard.css';

/**
 * Reusable metric card displaying a title, primary value, helper text, and pastel icon badge.
 */
function DashboardCard({ title, value, subtitle, icon: Icon, tone = 'lavender' }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>
        {Icon && (
          <span className={`stat-card-icon tone-${tone}`} aria-hidden="true">
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-card-value">{value}</div>
      {subtitle && <p className="stat-card-subtitle">{subtitle}</p>}
    </article>
  );
}

export default DashboardCard;
