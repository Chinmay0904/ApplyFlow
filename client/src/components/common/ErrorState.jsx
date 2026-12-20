import { AlertTriangleIcon } from './Icons.jsx';

export default function ErrorState({ message = 'Something went wrong.', onRetry, retryLabel = 'Try again' }) {
  return (
    <div className="state-box state-error" role="alert">
      <span className="state-icon">
        <AlertTriangleIcon size={24} />
      </span>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
