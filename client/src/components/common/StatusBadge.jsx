export default function StatusBadge({ status }) {
  const slug = String(status || 'unknown').toLowerCase().replace(/\s+/g, '-');
  return <span className={`badge status-${slug}`}>{status}</span>;
}
