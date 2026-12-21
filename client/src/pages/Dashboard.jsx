import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dashboardApi from '../api/dashboardApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Notice from '../components/common/Notice.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import StatusChart from '../components/dashboard/StatusChart.jsx';
import ActivityChart from '../components/dashboard/ActivityChart.jsx';
import FollowUpPanel from '../components/dashboard/FollowUpPanel.jsx';
import {
  BookmarkIcon,
  BriefcaseIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  InboxIcon,
  MinusCircleIcon,
  RefreshIcon,
  XIcon,
} from '../components/common/Icons.jsx';
import { getInitials } from '../components/layout/Topbar.jsx';
import { getMonogramTone } from '../utils/monogram.js';
import { formatDate } from '../utils/dateUtils.js';
import { getBrowserTimezone } from '../utils/timezones.js';

function syncLabel(lastUpdated, now) {
  if (!lastUpdated) return 'Live sync active';
  const seconds = Math.max(0, Math.floor((now - lastUpdated) / 1000));
  if (seconds < 45) return 'Synced just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Updated ${Math.max(1, minutes)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  return `Updated ${formatDate(new Date(lastUpdated).toISOString())}`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const timeZone = user?.timezone || getBrowserTimezone();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardApi.getSummary({ tz: timeZone });
      setSummary(data);
      setLastUpdated(Date.now());
      setNowTick(Date.now());
    } catch (err) {
      setError(err.message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, [timeZone]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !summary) {
    return <LoadingState label="Loading your dashboard..." />;
  }

  if (error && !summary) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!summary) return null;

  const counts = Object.fromEntries(summary.byStatus.map((entry) => [entry.status, entry.count]));
  const firstName = user?.name?.split(' ')[0] || 'there';

  // Applications dated in the last 7 UTC days, from the real activity series.
  const now = new Date();
  const weekStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6)
  )
    .toISOString()
    .slice(0, 10);
  const newThisWeek = summary.activity.reduce(
    (sum, entry) => (entry.date >= weekStart ? sum + entry.count : sum),
    0
  );

  // Every status gets a card, so the status cards always add up to the total.
  const cards = [
    {
      label: 'Total Applications',
      value: summary.total,
      tone: 'blue',
      icon: <BriefcaseIcon size={19} />,
      hint: `+${newThisWeek} new this week`,
      to: '/applications',
    },
    {
      label: 'Wishlist',
      value: counts.Wishlist || 0,
      tone: 'purple',
      icon: <BookmarkIcon size={19} />,
      badge: 'Ready',
      to: '/applications?status=Wishlist',
    },
    {
      label: 'Applied',
      value: counts.Applied || 0,
      tone: 'indigo',
      icon: <InboxIcon size={19} />,
      badge: 'In progress',
      to: '/applications?status=Applied',
    },
    {
      label: 'Assessments',
      value: counts.Assessment || 0,
      tone: 'amber',
      icon: <ClockIcon size={19} />,
      badge: 'Action needed',
      to: '/applications?status=Assessment',
    },
    {
      label: 'Interviews',
      value: counts.Interview || 0,
      tone: 'fuchsia',
      icon: <CalendarIcon size={19} />,
      badge: 'Upcoming',
      to: '/applications?status=Interview',
    },
    {
      label: 'Offers',
      value: counts.Offer || 0,
      tone: 'emerald',
      icon: <CheckCircleIcon size={19} />,
      badge: 'Goal',
      to: '/applications?status=Offer',
    },
    {
      label: 'Rejected',
      value: counts.Rejected || 0,
      tone: 'rose',
      icon: <XIcon size={19} />,
      badge: 'Reviewed',
      to: '/applications?status=Rejected',
    },
    {
      label: 'Withdrawn',
      value: counts.Withdrawn || 0,
      tone: 'slate',
      icon: <MinusCircleIcon size={19} />,
      badge: 'Archived',
      to: '/applications?status=Withdrawn',
    },
  ];

  const urgent = [
    ...summary.overdueFollowUps.map((application) => ({ application, kind: 'overdue' })),
    ...summary.dueTodayFollowUps.map((application) => ({ application, kind: 'today' })),
  ].slice(0, 3);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h2>Welcome back, {firstName}</h2>
          <div className="heading-sub-row">
            <p>Here is your application pipeline at a glance.</p>
            <span className="sync-pill">
              <span className="sync-dot" aria-hidden="true" />
              {syncLabel(lastUpdated, nowTick)}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-refresh btn-sm"
          onClick={load}
          disabled={loading}
          aria-busy={loading}
        >
          <RefreshIcon size={15} className={loading ? 'spin-icon' : ''} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {urgent.length > 0 && (
        <section className="card attention-card" aria-label="Needs attention">
          <div className="card-header">
            <div>
              <h3>Needs attention</h3>
              <span className="card-sub">Overdue and due-today follow-ups</span>
            </div>
            <Link to="/follow-ups" className="text-link">
              View all
            </Link>
          </div>
          <ul className="attention-list">
            {urgent.map(({ application, kind }) => (
              <li key={application._id}>
                <Link to={`/applications/${application._id}`} className="attention-item">
                  <span className={`attention-dot attention-${kind}`} aria-hidden="true" />
                  <span className="attention-main">
                    <strong>{application.companyName}</strong>
                    <small>{application.jobRole}</small>
                  </span>
                  <span className={`attention-tag attention-tag-${kind}`}>
                    {kind === 'overdue' ? 'Overdue' : 'Due today'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="stat-grid" aria-label="Application statistics">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <section className="charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Application status</h3>
              <span className="card-sub">Distribution across your pipeline</span>
            </div>
            <span className="pill-count">All {summary.total} applications</span>
          </div>
          <StatusChart data={summary.byStatus} />
        </div>
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Application activity</h3>
              <span className="card-sub">By application date</span>
            </div>
          </div>
          <ActivityChart data={summary.activity} />
        </div>
      </section>

      <section className="dashboard-lower">
        <div className="card">
          <div className="card-header">
            <h3>Recent applications</h3>
            <Link to="/applications" className="text-link">
              View all
            </Link>
          </div>
          {summary.recentApplications.length === 0 ? (
            <EmptyState
              title="No applications yet"
              message="Add your first internship or job application to get started."
            >
              <Link to="/applications/new" className="btn btn-primary btn-sm">
                Add Application
              </Link>
            </EmptyState>
          ) : (
            <ul className="recent-list">
              {summary.recentApplications.map((application) => (
                <li key={application._id}>
                  <Link to={`/applications/${application._id}`} className="recent-item">
                    <span
                      className={`avatar avatar-sm avatar-tone-${getMonogramTone(application.companyName)}`}
                    >
                      {getInitials(application.companyName)}
                    </span>
                    <span className="recent-main">
                      <strong>{application.companyName}</strong>
                      <small>
                        {application.jobRole} &middot; Applied {formatDate(application.applicationDate)}
                      </small>
                    </span>
                    <StatusBadge status={application.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <FollowUpPanel
          overdue={summary.overdueFollowUps}
          dueToday={summary.dueTodayFollowUps}
          upcoming={summary.upcomingFollowUps}
          timeZone={timeZone}
        />
      </section>
    </div>
  );
}
