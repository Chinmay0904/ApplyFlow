import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import authApi from '../api/authApi.js';
import Notice from '../components/common/Notice.jsx';
import { ArrowLeftIcon, ArrowRightIcon, LockIcon } from '../components/common/Icons.jsx';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!token) return setError('This reset link is missing its token. Request a new link.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setSubmitting(true);
    try {
      await authApi.resetPassword({ token, password, confirmPassword });
      setDone(true);
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Choose a new password</h2>
      <p className="auth-subtitle">Your reset link is valid for 30 minutes.</p>
      {error && <Notice type="error">{error}</Notice>}
      {done ? (
        <Notice type="success">Password reset successfully. You can now log in.</Notice>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="new-password">New password</label>
            <div className="input-icon">
              <LockIcon size={17} />
              <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <div className="input-icon">
              <LockIcon size={17} />
              <input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={submitting}>
            {submitting ? 'Updating password...' : <><span>Reset password</span><ArrowRightIcon size={16} className="btn-arrow" /></>}
          </button>
        </form>
      )}
      <p className="auth-switch">
        <Link to="/login" className="auth-back-link"><ArrowLeftIcon size={14} />Back to log in</Link>
      </p>
    </div>
  );
}
