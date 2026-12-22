import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import applicationApi from '../api/applicationApi.js';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import { ChartIcon, PlusIcon } from '../components/common/Icons.jsx';
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  STATUS_COLORS,
  WORK_MODES,
} from '../utils/constants.js';

const WORK_MODE_COLORS = { Remote: '#5b5fef', Hybrid: '#14b8a6', 'On-site': '#f59e0b' };
const JOB_TYPE_COLORS = ['#7c5cfc', '#0ea5e9', '#f43f5e'];

function percent(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export default function Analytics() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    applicationApi
      .listAll()
      .then((items) => setApplications(items))
      .catch((err) => setError(err.message || 'Could not load analytics.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const metrics = useMemo(() => {
    const total = applications.length;
    const statusCounts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
    applications.forEach((app) => {
      if (statusCounts[app.status] !== undefined) statusCounts[app.status] += 1;
    });

    const applied = Math.max(total - statusCounts.Wishlist, 0);
    const responded =
      statusCounts.Assessment + statusCounts.Interview + statusCounts.Offer;
    const offered = statusCounts.Offer;
    const assessedOrBeyond = statusCounts.Assessment + statusCounts.Interview + statusCounts.Offer;
    const interviews = statusCounts.Interview + statusCounts.Offer;
    const active =
      statusCounts.Wishlist +
      statusCounts.Applied +
      statusCounts.Assessment +
      statusCounts.Interview;

    const now = new Date();
    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const thisMonth = applications.filter((app) =>
      String(app.applicationDate || '').startsWith(monthPrefix)
    ).length;

    return {
      total,
      responseRate: percent(responded, applied),
      assessmentToInterview: percent(interviews, assessedOrBeyond),
      offerRate: percent(offered, applied),
      active,
      thisMonth,
    };
  }, [applications]);

  const funnelData = useMemo(() => {
    const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
    applications.forEach((app) => {
      if (counts[app.status] !== undefined) counts[app.status] += 1;
    });
    return APPLICATION_STATUSES.map((status) => ({
      status,
      count: counts[status],
      fill: STATUS_COLORS[status],
    }));
  }, [applications]);

  const trendData = useMemo(() => {
    const buckets = new Map();
    applications.forEach((app) => {
      const raw = String(app.applicationDate || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(raw)) return;
      buckets.set(raw, (buckets.get(raw) || 0) + 1);
    });
    return [...buckets.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([month, count]) => ({
        month: new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        }),
        count,
      }));
  }, [applications]);

  const workModeData = useMemo(
    () =>
      WORK_MODES.map((mode) => ({
        name: mode,
        value: applications.filter((app) => app.workMode === mode).length,
      })).filter((entry) => entry.value > 0),
    [applications]
  );

  const jobTypeData = useMemo(
    () =>
      JOB_TYPES.map((type) => ({
        name: type,
        count: applications.filter((app) => app.jobType === type).length,
      })),
    [applications]
  );

  if (loading) return <LoadingState label="Loading analytics..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (applications.length === 0) {
    return (
      <div className="page-stack">
        <div className="page-head">
          <div>
            <h2>Analytics</h2>
            <p className="muted">Insights computed from your real application data.</p>
          </div>
        </div>
        <EmptyState
          icon={<ChartIcon size={24} />}
          title="No data to analyse yet"
          message="Add a few applications and this page will show your response rate, funnel and trends."
        >
          <Link to="/applications/new" className="btn btn-primary">
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        </EmptyState>
      </div>
    );
  }

  const kpis = [
    { label: 'Response Rate', value: `${metrics.responseRate}%`, hint: 'Assessment or later / applied' },
    {
      label: 'Assessment \u2192 Interview',
      value: `${metrics.assessmentToInterview}%`,
      hint: 'Reached Interview or Offer',
    },
    { label: 'Offer Rate', value: `${metrics.offerRate}%`, hint: 'Offers / applied' },
    { label: 'Active Pipeline', value: metrics.active, hint: 'Not rejected or withdrawn' },
    { label: 'This Month', value: metrics.thisMonth, hint: 'Applications added' },
  ];

  return (
    <div className="page-stack analytics-page">
      <div className="page-head">
        <div>
          <h2>Analytics</h2>
          <p className="muted">Insights computed from your {applications.length} applications.</p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          <PlusIcon size={16} />
          <span>Add Application</span>
        </Link>
      </div>

      <div className="kpi-grid">
        {kpis.map((kpi) => (
          <div className="card kpi-card" key={kpi.label}>
            <span className="kpi-label">{kpi.label}</span>
            <strong className="kpi-value">{kpi.value}</strong>
            <span className="kpi-hint">{kpi.hint}</span>
          </div>
        ))}
      </div>

      <div className="analytics-grid">
        <section className="card chart-card chart-wide">
          <div className="card-header">
            <div>
              <h3>Pipeline Funnel</h3>
              <span className="card-sub">Applications at each stage</span>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={funnelData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e9f5" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#6b7280' }} interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} width={40} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Applications">
                  {funnelData.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card chart-card">
          <div className="card-header">
            <div>
              <h3>Applications by Month</h3>
              <span className="card-sub">Last 12 active months</span>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e9f5" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} width={40} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#7c5cfc" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card chart-card">
          <div className="card-header">
            <div>
              <h3>By Work Mode</h3>
              <span className="card-sub">Remote / Hybrid / On-site</span>
            </div>
          </div>
          {workModeData.length === 0 ? (
            <p className="muted">No work mode data yet.</p>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={workModeData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {workModeData.map((entry) => (
                      <Cell key={entry.name} fill={WORK_MODE_COLORS[entry.name] || '#7c5cfc'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="chart-legend">
                {workModeData.map((entry) => (
                  <span key={entry.name}>
                    <i style={{ background: WORK_MODE_COLORS[entry.name] || '#7c5cfc' }} />
                    {entry.name}: {entry.value}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card chart-card">
          <div className="card-header">
            <div>
              <h3>By Job Type</h3>
              <span className="card-sub">Internship / Full-Time / Part-Time</span>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={jobTypeData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e9f5" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  width={78}
                />
                <Tooltip />
                <Bar dataKey="count" name="Applications" radius={[0, 6, 6, 0]}>
                  {jobTypeData.map((entry, index) => (
                    <Cell key={entry.name} fill={JOB_TYPE_COLORS[index % JOB_TYPE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
