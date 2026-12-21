import { useCallback, useEffect, useState } from 'react';
import applicationApi from '../api/applicationApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import Notice from '../components/common/Notice.jsx';
import FollowUpItem from '../components/common/FollowUpItem.jsx';
import { CheckCircleIcon } from '../components/common/Icons.jsx';
import {
  describeTimezone,
  formatDate,
  todayInTimezone,
} from '../utils/dateUtils.js';
import { getBrowserTimezone } from '../utils/timezones.js';

const SECTION_META = [
  {
    key: 'overdue',
    title: 'Overdue follow-ups',
    hint: 'Follow-up date has passed. Reach out as soon as you can.',
    empty: 'No overdue follow-ups. You are up to date.',
  },
  {
    key: 'today',
    title: 'Follow-ups due today',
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
  const { user } = useAuth();
  const timeZone = user?.timezone || getBrowserTimezone();
  const tzLabel = describeTimezone(timeZone);
  const today = todayInTimezone(timeZone);

  const sections = SECTION_META.map((section) =>
    section.key === 'today'
      ? {
          ...section,
          hint: `Due today, ${formatDate(`${today}T00:00:00.000Z`)} in your timezone (${tzLabel}).`,
        }
      : section
  );

  const [lists, setLists] = useState({ overdue: [], today: [], upcoming: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: 'followUp', limit: 100, tz: timeZone };
      const [overdue, todayList, upcoming] = await Promise.all([
        applicationApi.list({ ...params, followUp: 'overdue' }),
        applicationApi.list({ ...params, followUp: 'today' }),
        applicationApi.list({ ...params, followUp: 'upcoming' }),
      ]);
      setLists({
        overdue: overdue.items,
        today: todayList.items,
        upcoming: upcoming.items,
      });
    } catch (err) {
      setError(err.message || 'Could not load follow-ups.');
    } finally {
      setLoading(false);
    }
  }, [timeZone]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkDone = async (application) => {
    setNotice('');
    setActionError('');
    try {
      await applicationApi.update(application._id, { followUpDate: null });
      setNotice(`Follow-up for ${application.companyName} marked as done`);
      await load();
    } catch (err) {
      setActionError(err.message || 'Could not update the follow-up.');
    }
  };

  const handleReschedule = async (application, date) => {
    setNotice('');
    setActionError('');
    try {
      await applicationApi.update(application._id, {
        followUpDate: date,
        followUpTime: application.followUpTime || null,
      });
      setNotice(`Follow-up for ${application.companyName} moved to ${formatDate(`${date}T00:00:00.000Z`)}`);
      await load();
    } catch (err) {
      setActionError(err.message || 'Could not reschedule the follow-up.');
    }
  };

  const scrollToSection = (key) => {
    document.getElementById(`followups-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

      {notice && (
        <Notice type="success" onClose={() => setNotice('')}>
          {notice}
        </Notice>
      )}
      {actionError && (
        <Notice type="error" onClose={() => setActionError('')}>
          {actionError}
        </Notice>
      )}

      <div className="followup-summary">
        {sections.map((section) => (
          <button
            key={section.key}
            type="button"
            className={`summary-pill summary-pill-${section.key}`}
            onClick={() => scrollToSection(section.key)}
            title={`Jump to ${section.title.toLowerCase()}`}
          >
            <span className="count-pill">{lists[section.key].length}</span>
            <span>{section.title}</span>
          </button>
        ))}
        <span className="followup-tz" title="Follow-up dates are compared in this timezone">
          Timezone: {tzLabel}
        </span>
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
        sections.map((section) => {
          const items = lists[section.key];
          return (
            <section
              key={section.key}
              id={`followups-${section.key}`}
              className="card"
              aria-labelledby={`followup-${section.key}`}
            >
              <div className="card-header">
                <div>
                  <h3 id={`followup-${section.key}`}>{section.title}</h3>
                  <span className="card-sub">{section.hint}</span>
                </div>
                <span className={`count-pill count-pill-${section.key}`}>{items.length}</span>
              </div>
              {items.length === 0 ? (
                <div className="followup-empty-box">
                  <CheckCircleIcon size={20} />
                  <span>{section.empty}</span>
                </div>
              ) : (
                <ul className="followup-list">
                  {items.map((application) => (
                    <li key={application._id}>
                      <FollowUpItem
                        application={application}
                        timeZone={timeZone}
                        onMarkDone={handleMarkDone}
                        onReschedule={handleReschedule}
                      />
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
