import { XIcon } from './Icons.jsx';

export default function Notice({ type = 'success', children, onClose }) {
  return (
    <div className={`notice notice-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button type="button" className="notice-close" onClick={onClose} aria-label="Dismiss message">
          <XIcon size={15} />
        </button>
      )}
    </div>
  );
}
