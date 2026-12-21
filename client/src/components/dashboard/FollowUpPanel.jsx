import { Link } from 'react-router-dom';
import FollowUpItem from '../common/FollowUpItem.jsx';

export default function FollowUpPanel({ overdue = [], dueToday = [], upcoming = [], timeZone }) {
  const groups = [
    { key: 'overdue', title: 'Overdue', items: overdue, empty: 'No overdue follow-ups.' },
    { key: 'today', title: 'Due today', items: dueToday, empty: 'Nothing due today.' },
    { key: 'upcoming', title: 'Upcoming', items: upcoming, empty: 'No upcoming follow-ups.' },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <h3>Follow-ups</h3>
        <Link to="/follow-ups" className="text-link">
          View all
        </Link>
      </div>
      <div className="followup-panel">
        {groups.map((group) => (
          <div key={group.key} className={`followup-group followup-group-${group.key}`}>
            <h4>
              {group.title}
              <span className="count-pill">{group.items.length}</span>
            </h4>
            {group.items.length === 0 ? (
              <p className="muted small">{group.empty}</p>
            ) : (
              <ul className="followup-list">
                {group.items.map((application) => (
                  <li key={application._id}>
                    <FollowUpItem application={application} timeZone={timeZone} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
