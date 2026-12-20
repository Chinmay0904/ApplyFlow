import { InboxIcon } from './Icons.jsx';

export default function EmptyState({ icon, title, message, children }) {
  return (
    <div className="state-box state-empty">
      <span className="state-icon">{icon || <InboxIcon size={24} />}</span>
      {title && <h3>{title}</h3>}
      {message && <p>{message}</p>}
      {children}
    </div>
  );
}
