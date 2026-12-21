import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { InboxIcon, PlusIcon } from '../common/Icons.jsx';
import { STATUS_COLORS } from '../../utils/constants.js';
import {
  addDaysToDateString,
  formatDate,
  formatShortDate,
  isValidDateOnly,
} from '../../utils/dateUtils.js';

/**
 * Build a continuous day-by-day series so the date axis has no holes
 * (for example Saturday and Sunday with zero applications still get a tick).
 */
function buildContinuousSeries(data) {
  const valid = (data || [])
    .filter((entry) => isValidDateOnly(entry.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (valid.length === 0) return { series: [], ticks: [] };

  const byDate = new Map(valid.map((entry) => [entry.date, entry]));
  const last = valid[valid.length - 1].date;
  const oldestAllowed = addDaysToDateString(last, -30);
  const start = valid[0].date < oldestAllowed ? oldestAllowed : valid[0].date;

  const series = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= last && guard < 400) {
    const found = byDate.get(cursor);
    series.push({
      date: cursor,
      count: found?.count || 0,
      byStatus: found?.byStatus || {},
    });
    cursor = addDaysToDateString(cursor, 1);
    guard += 1;
  }

  // Evenly spaced labels so dates never collide on narrow screens.
  let ticks;
  if (series.length <= 8) {
    ticks = series.map((point) => point.date);
  } else {
    const step = Math.ceil(series.length / 6);
    ticks = Array.from(
      new Set(series.filter((_, index) => index % step === 0 || index === series.length - 1).map((point) => point.date))
    );
  }
  return { series, ticks };
}

function buildYTicks(maxCount) {
  if (maxCount <= 4) {
    return Array.from({ length: maxCount + 1 }, (_, index) => index);
  }
  const step = Math.ceil(maxCount / 4);
  const ticks = [0];
  for (let value = step; value < maxCount; value += step) ticks.push(value);
  ticks.push(maxCount);
  return Array.from(new Set(ticks));
}

function ActivityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const entries = Object.entries(point.byStatus || {});
  return (
    <div className="chart-tooltip">
      <strong>{formatDate(label)}</strong>
      <span>
        {point.count} {point.count === 1 ? 'application' : 'applications'}
      </span>
      {entries.length > 0 && (
        <ul className="chart-tooltip-list">
          {entries.map(([status, count]) => (
            <li key={status}>
              <i style={{ background: STATUS_COLORS[status] || '#94a3b8' }} />
              <span>{status}</span>
              <b>{count}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ActivityChart({ data }) {
  const reduceMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!data || data.length === 0) {
    return (
      <div className="chart-empty chart-empty-activity">
        <span className="chart-empty-icon" aria-hidden="true">
          <InboxIcon size={28} />
        </span>
        <p>No application activity yet. Add an application to see your timeline.</p>
        <Link to="/applications/new" className="btn btn-outline-indigo btn-sm chart-empty-cta">
          <PlusIcon size={15} />
          Add First Application
        </Link>
      </div>
    );
  }

  const { series, ticks } = buildContinuousSeries(data);
  const maxCount = Math.max(1, ...series.map((point) => point.count));
  const yTicks = buildYTicks(maxCount);
  const yMax = yTicks[yTicks.length - 1];

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={series} margin={{ top: 8, right: 28, left: -20, bottom: 4 }}>
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b5fef" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#7c5cfc" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            ticks={ticks}
            interval={0}
            minTickGap={0}
            tickFormatter={formatShortDate}
            tick={{ fontSize: 11.5, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
            height={34}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, yMax]}
            ticks={yTicks}
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={<ActivityTooltip />}
            cursor={{ stroke: '#c7d2fe', strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#5b5fef"
            strokeWidth={2}
            fill="url(#activityFill)"
            dot={{ r: 3, fill: '#5b5fef', strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            isAnimationActive={!reduceMotion}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
