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
import { formatDate } from '../utils/dateUtils.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardApi.getSummary();
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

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
    },
    {
      label: 'Wishlist',
      value: counts.Wishlist || 0,
      tone: 'purple',
      icon: <BookmarkIcon size={19} />,
      badge: 'Ready',
    },
    {
      label: 'Applied',
      value: counts.Applied || 0,
      tone: 'indigo',
      icon: <InboxIcon size={19} />,
      badge: 'In progress',
    },
    {
      label: 'Assessments',
      value: counts.Assessment || 0,
      tone: 'amber',
      icon: <ClockIcon size={19} />,
      badge: 'Action needed',
    },
    {
      label: 'Interviews',
      value: counts.Interview || 0,
      tone: 'fuchsia',
      icon: <CalendarIcon size={19} />,
      badge: 'Upcoming',
    },
    {
      label: 'Offers',
      value: counts.Offer || 0,
      tone: 'emerald',
      icon: <CheckCircleIcon size={19} />,
      badge: 'Goal',
    },
    {
      label: 'Rejected',
      value: counts.Rejected || 0,
      tone: 'rose',
      icon: <XIcon size={19} />,
      badge: 'Reviewed',
    },
    {
      label: 'Withdrawn',
      value: counts.Withdrawn || 0,
      tone: 'slate',
      icon: <MinusCircleIcon size={19} />,
      badge: 'Archived',
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h2>Welcome back, {firstName}</h2>
          <div className="heading-sub-row">
            <p>Here is your application pipeline at a glance.</p>
            <span className="sync-pill">
              <span className="sync-dot" aria-hidden="true" />
              Live sync active
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-refresh btn-sm"
          onClick={load}
          disabled={loading}
        >
          <RefreshIcon size={15} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <Notice type="error">{error}</Notice>}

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
                    <span className="avatar avatar-sm">{getInitials(application.companyName)}</span>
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
        />
      </section>
    </div>
  );
}
