import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  UserIcon,
} from '../components/common/Icons.jsx';
import { validateRegisterForm } from '../utils/validation.js';
import { getPasswordStrength } from '../utils/passwordStrength.js';
import { getOAuthErrorMessage } from '../utils/oauthErrors.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
  const strength = getPasswordStrength(values.password);
  const confirmMatches = Boolean(values.confirmPassword) && values.confirmPassword === values.password;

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
    const validationErrors = validateRegisterForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message || 'Could not create the account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Create your account</h2>
      <p className="auth-subtitle">Start tracking internships and job applications in minutes.</p>

      {shownError && (
        <Notice type="error" onClose={dismissError}>
          {shownError}
        </Notice>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="name">Full name</label>
          <div className="input-icon">
            <UserIcon size={17} />
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Alex Morgan"
              value={values.name}
              onChange={handleChange}
              className={errors.name ? 'has-error' : ''}
              aria-invalid={Boolean(errors.name)}
            />
          </div>
          {errors.name && (
            <p className="field-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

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
          <label htmlFor="password">Password</label>
          <div className="input-icon input-icon-password">
            <LockIcon size={17} />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
          {values.password && (
            <div className={`password-strength strength-${strength.tone}`} aria-live="polite">
              <div className="strength-bars" aria-hidden="true">
                {[1, 2, 3, 4].map((step) => (
                  <span key={step} className={step <= strength.score ? 'is-on' : ''} />
                ))}
              </div>
              <span className="strength-label">{strength.label}</span>
            </div>
          )}
          {errors.password && (
            <p className="field-error" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <div className="input-icon input-icon-password">
            <LockIcon size={17} />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={values.confirmPassword}
              onChange={handleChange}
              className={errors.confirmPassword ? 'has-error' : ''}
              aria-invalid={Boolean(errors.confirmPassword)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirm((current) => !current)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={showConfirm}
            >
              {showConfirm ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
            </button>
          </div>
          {values.confirmPassword && !errors.confirmPassword && (
            <p className={`field-hint ${confirmMatches ? 'is-match' : 'is-mismatch'}`} aria-live="polite">
              {confirmMatches ? 'Passwords match' : 'Passwords do not match yet'}
            </p>
          )}
          {errors.confirmPassword && (
            <p className="field-error" role="alert">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block auth-submit"
          disabled={submitting}
        >
          {submitting ? (
            'Creating account...'
          ) : (
            <>
              <span>Create account</span>
              <ArrowRightIcon size={16} className="btn-arrow" />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>

      <div className="auth-divider" role="separator" aria-label="Other sign-up options">
        <span>Or continue with</span>
      </div>
      {googleEnabled ? (
        <a href="/api/auth/google?from=register" className="btn btn-google btn-block">
          <GoogleIcon size={17} />
          Sign up with Google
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
            Sign up with Google
          </button>
          <p className="auth-google-note">
            Google sign-in is not available on this server yet. Use email and password instead.
          </p>
        </>
      )}
    </div>
  );
}
