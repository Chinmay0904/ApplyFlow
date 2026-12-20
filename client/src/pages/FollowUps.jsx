import { useCallback, useEffect, useState } from 'react';
import applicationApi from '../api/applicationApi.js';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import FollowUpItem from '../components/common/FollowUpItem.jsx';

const SECTIONS = [
  {
    key: 'overdue',
    title: 'Overdue follow-ups',
    hint: 'Follow-up date has passed. Reach out as soon as you can.',
    empty: 'No overdue follow-ups. You are up to date.',
  },
  {
    key: 'today',
    title: 'Follow-ups due today',
    hint: 'These follow-ups are due on today\u2019s UTC date.',
    empty: 'Nothing is due today.',
  },
  {
    key: 'upcoming',
    title: 'Upcoming follow-ups',
    hint: 'Planned follow-ups for future dates.',
    empty: 'No upcoming follow-ups scheduled.',
  },
];

export default function FollowUps() {
  const [lists, setLists] = useState({ overdue: [], today: [], upcoming: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: 'followUp', limit: 100 };
      const [overdue, today, upcoming] = await Promise.all([
        applicationApi.list({ ...params, followUp: 'overdue' }),
        applicationApi.list({ ...params, followUp: 'today' }),
        applicationApi.list({ ...params, followUp: 'upcoming' }),
      ]);
      setLists({
        overdue: overdue.items,
        today: today.items,
        upcoming: upcoming.items,
      });
    } catch (err) {
      setError(err.message || 'Could not load follow-ups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h2>Follow-ups</h2>
          <p>
            Track interviews, assessments and check-ins. Closed applications (Rejected, Withdrawn)
            are not shown here.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="followup-summary">
        {SECTIONS.map((section) => (
          <div key={section.key} className={`summary-pill summary-pill-${section.key}`}>
            <span className="count-pill">{lists[section.key].length}</span>
            <span>{section.title}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="card">
          <LoadingState label="Loading follow-ups..." />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : (
        SECTIONS.map((section) => {
          const items = lists[section.key];
          return (
            <section key={section.key} className="card" aria-labelledby={`followup-${section.key}`}>
              <div className="card-header">
                <div>
                  <h3 id={`followup-${section.key}`}>{section.title}</h3>
                  <span className="card-sub">{section.hint}</span>
                </div>
                <span className={`count-pill count-pill-${section.key}`}>{items.length}</span>
              </div>
              {items.length === 0 ? (
                <p className="muted followup-empty">{section.empty}</p>
              ) : (
                <ul className="followup-list">
                  {items.map((application) => (
                    <li key={application._id}>
                      <FollowUpItem application={application} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
