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
import { formatDate, formatShortDate } from '../../utils/dateUtils.js';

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

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b5fef" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#7c5cfc" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
            minTickGap={16}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            labelFormatter={(label) => formatDate(label)}
            formatter={(value) => [value, 'Applications']}
            contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13 }}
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
