import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_COLORS } from '../../utils/constants.js';
import { FolderIcon } from '../common/Icons.jsx';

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

// X-axis tick with a coloured dot above the status label.
function StatusTick({ x, y, payload }) {
  const color = STATUS_COLORS[payload.value] || '#94a3b8';
  return (
    <g transform={`translate(${x},${y})`}>
      <circle cx="0" cy="9" r="3.5" fill={color} />
      <text x="0" y="26" textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
        {payload.value}
      </text>
    </g>
  );
}

function StatusTooltip({ active, payload, total }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const percent = total > 0 ? Math.round((point.count / total) * 100) : 0;
  return (
    <div className="chart-tooltip">
      <strong>
        <i style={{ background: STATUS_COLORS[point.status] || '#94a3b8' }} />
        {point.status}
      </strong>
      <span>
        {point.count} {point.count === 1 ? 'application' : 'applications'} ({percent}%)
      </span>
      <span className="chart-tooltip-sub">Share of all applications</span>
    </div>
  );
}

export default function StatusChart({ data }) {
  const reduceMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hasData = Array.isArray(data) && data.some((entry) => entry.count > 0);

  if (!hasData) {
    return (
      <div className="chart-empty chart-empty-status">
        <span className="chart-empty-icon" aria-hidden="true">
          <FolderIcon size={28} />
        </span>
        <p>No application data yet — start tracking your journey!</p>
      </div>
    );
  }

  const total = data.reduce((sum, entry) => sum + entry.count, 0);
  const maxCount = Math.max(1, ...data.map((entry) => entry.count));
  const yTicks = buildYTicks(maxCount);
  const yMax = yTicks[yTicks.length - 1];

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="status"
            tick={<StatusTick />}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
            interval={0}
            height={50}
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
            cursor={{ fill: '#eef2ff' }}
            content={<StatusTooltip total={total} />}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={!reduceMotion}>
            {data.map((entry) => (
              <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#5b5fef'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
