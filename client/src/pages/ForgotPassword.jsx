import { useState } from 'react';
import { Link } from 'react-router-dom';
import authApi from '../api/authApi.js';
import Notice from '../components/common/Notice.jsx';
import { ArrowLeftIcon, ArrowRightIcon, MailIcon } from '../components/common/Icons.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setResult(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Email is required');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError('Please provide a valid email address');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const response = await authApi.forgotPassword({ email: trimmed });
      setResult(response);
    } catch (err) {
      setServerError(err.message || 'Could not send the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Reset your password</h2>
      <p className="auth-subtitle">Enter your account email to request a password reset.</p>

      {serverError && <Notice type="error">{serverError}</Notice>}
      {result && (
        <Notice type="info">
          {result.message}
          {result.data?.mailerConfigured === false &&
            ' Email delivery is not configured on this server yet, so no email will be sent. Ask the project owner to reset your password.'}
        </Notice>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <div className="input-icon">
            <MailIcon size={17} />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              className={error ? 'has-error' : ''}
              aria-invalid={Boolean(error)}
            />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block auth-submit"
          disabled={submitting}
        >
          {submitting ? (
            'Sending request...'
          ) : (
            <>
              <span>Request password reset</span>
              <ArrowRightIcon size={16} className="btn-arrow" />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/login" className="auth-back-link">
          <ArrowLeftIcon size={14} />
          Back to log in
        </Link>
      </p>
    </div>
  );
}
