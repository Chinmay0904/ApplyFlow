import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import authApi from '../api/authApi.js';
import Notice from '../components/common/Notice.jsx';
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
} from '../components/common/Icons.jsx';
import { validateLoginForm } from '../utils/validation.js';
import { getOAuthErrorMessage } from '../utils/oauthErrors.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.resolve(authApi.getAuthProviders?.())
      .then((response) => {
        if (active && response?.data) setGoogleEnabled(response.data.google !== false);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const oauthError = searchParams.get('oauthError');
  const oauthMessage = getOAuthErrorMessage(oauthError);
  const shownError = serverError || oauthMessage;

  const dismissError = () => {
    if (serverError) setServerError('');
    if (oauthError) {
      const next = new URLSearchParams(searchParams);
      next.delete('oauthError');
      setSearchParams(next, { replace: true });
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    const validationErrors = validateLoginForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : '/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message || 'Could not log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Welcome back</h2>
      <p className="auth-subtitle">Log in to continue tracking your applications.</p>

      {shownError && (
        <Notice type="error" onClose={dismissError}>
          {shownError}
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
              value={values.email}
              onChange={handleChange}
              className={errors.email ? 'has-error' : ''}
              aria-invalid={Boolean(errors.email)}
            />
          </div>
          {errors.email && (
            <p className="field-error" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <div className="label-row">
            <label htmlFor="password">Password</label>
            <Link to="/forgot-password" className="auth-forgot">
              Forgot password?
            </Link>
          </div>
          <div className="input-icon input-icon-password">
            <LockIcon size={17} />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={values.password}
              onChange={handleChange}
              className={errors.password ? 'has-error' : ''}
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
            </button>
          </div>
          {errors.password && (
            <p className="field-error" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block auth-submit"
          disabled={submitting}
        >
          {submitting ? (
            'Logging in...'
          ) : (
            <>
              <LockIcon size={16} />
              <span>Log in</span>
              <ArrowRightIcon size={16} className="btn-arrow" />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        New to ApplyFlow? <Link to="/register">Create an account</Link>
      </p>

      <div className="auth-divider" role="separator" aria-label="Other sign-in options">
        <span>Or continue with</span>
      </div>
      {googleEnabled ? (
        <a href="/api/auth/google?from=login" className="btn btn-google btn-block">
          <GoogleIcon size={17} />
          Sign in with Google
        </a>
      ) : (
        <>
          <button
            type="button"
            className="btn btn-google btn-block"
            disabled
            title="Google sign-in is not set up on this server yet"
          >
            <GoogleIcon size={17} />
            Sign in with Google
          </button>
          <p className="auth-google-note">
            Google sign-in is not available on this server yet. Use email and password instead.
          </p>
        </>
      )}
    </div>
  );
}
