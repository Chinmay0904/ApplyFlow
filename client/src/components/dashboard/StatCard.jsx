import { Link } from 'react-router-dom';

export default function StatCard({ label, value, tone = 'blue', icon, badge, hint, to }) {
  const content = (
    <>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        {badge && <span className="stat-badge">{badge}</span>}
      </div>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={`stat-card stat-card-link tone-${tone}`}
        aria-label={`${label}: ${value}. Open in My Applications`}
      >
        {content}
      </Link>
    );
  }

  return <div className={`stat-card tone-${tone}`}>{content}</div>;
}
