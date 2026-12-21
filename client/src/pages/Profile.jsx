import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import authApi from '../api/authApi.js';
import dashboardApi from '../api/dashboardApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import Notice from '../components/common/Notice.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { getInitials } from '../components/layout/Topbar.jsx';
import {
  CheckCircleIcon,
  DevicesIcon,
  DownloadIcon,
  GoogleIcon,
  LockIcon,
  TrashIcon,
} from '../components/common/Icons.jsx';
import { formatDate, todayUTC } from '../utils/dateUtils.js';
import { saveBlob } from '../utils/download.js';
import { getBrowserTimezone, getTimezoneOptions } from '../utils/timezones.js';
import { getPasswordStrength } from '../utils/passwordStrength.js';

const AVATAR_COLORS = [
  { key: 'indigo', label: 'Indigo' },
  { key: 'violet', label: 'Violet' },
  { key: 'emerald', label: 'Emerald' },
  { key: 'amber', label: 'Amber' },
  { key: 'rose', label: 'Rose' },
  { key: 'sky', label: 'Sky' },
];

function TypedDeleteDialog({ open, loading, onCancel, onConfirm }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setText('');
      return undefined;
    }
    inputRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="dialog-overlay" role="presentation" onClick={() => !loading && onCancel()}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="delete-account-title">Delete account?</h3>
        <p>
          This permanently deletes your account and every application in it. This action cannot
          be undone. Type <strong>DELETE</strong> to confirm.
        </p>
        <div className="form-field">
          <label htmlFor="delete-account-confirm">Type DELETE to confirm</label>
          <input
            ref={inputRef}
            id="delete-account-confirm"
            type="text"
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="DELETE"
          />
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={loading || text !== 'DELETE'}
          >
            {loading ? 'Deleting...' : 'Delete my account'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, updateProfile, changePassword, logoutAll, deleteAccount } = useAuth();

  const [summary, setSummary] = useState(null);
  const [profileForm, setProfileForm] = useState(() => ({
    name: user?.name || '',
    currency: user?.currency || 'INR',
    timezone: user?.timezone || getBrowserTimezone(),
  }));
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingColor, setSavingColor] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(true);

  const googleConnected = user.provider === 'google' || user.provider === 'both';
  const hasLocalPassword = user.provider !== 'google';
  const timezoneOptions = getTimezoneOptions(profileForm.timezone || user.timezone);

  useEffect(() => {
    let active = true;
    dashboardApi
      .getSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) setSummary(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Disable Connect Google with a clear note when the server has no Google OAuth setup.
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

  // Jump to the security card when the profile menu links to /profile#security.
  useEffect(() => {
    if (location.hash !== '#security') return;
    const target = document.getElementById('security');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const clearMessages = () => {
    setNotice('');
    setActionError('');
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((current) => ({ ...current, [name]: value }));
    setProfileErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    clearMessages();
    const errors = {};
    if (profileForm.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingProfile(true);
    try {
      const response = await updateProfile({
        name: profileForm.name.trim(),
        currency: profileForm.currency,
        timezone: profileForm.timezone,
      });
      setProfileForm({
        name: response.data.user.name,
        currency: response.data.user.currency,
        timezone: response.data.user.timezone || getBrowserTimezone(),
      });
      setNotice('Profile updated successfully');
    } catch (error) {
      setActionError(error.message || 'Could not update your profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarColor = async (tone) => {
    if (tone === user.avatarColor) return;
    clearMessages();
    setSavingColor(tone);
    try {
      await updateProfile({ avatarColor: tone });
      setNotice('Avatar colour updated');
    } catch (error) {
      setActionError(error.message || 'Could not update the avatar colour.');
    } finally {
      setSavingColor('');
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const handlePasswordSave = async (event) => {
    event.preventDefault();
    clearMessages();
    const errors = {};
    if (hasLocalPassword && !passwordForm.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }
    if (!passwordForm.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordForm.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters';
    }
    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingPassword(true);
    try {
      await changePassword({
        ...(hasLocalPassword ? { currentPassword: passwordForm.currentPassword } : {}),
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setNotice(
        hasLocalPassword
          ? 'Password updated successfully'
          : 'Password set. You can now log in with your email and password too.'
      );
    } catch (error) {
      setActionError(error.message || 'Could not update your password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOutEverywhere = async () => {
    setSigningOutAll(true);
    clearMessages();
    try {
      await logoutAll();
      navigate('/login', { replace: true });
    } catch (error) {
      setSignOutOpen(false);
      setActionError(error.message || 'Could not sign out from all devices. Please try again.');
    } finally {
      setSigningOutAll(false);
    }
  };

  const handleExport = async () => {
    clearMessages();
    setExporting(true);
    try {
      const blob = await applicationApi.exportCsv();
      saveBlob(blob, `applyflow-applications-${todayUTC()}.csv`);
    } catch (error) {
      setActionError(error.message || 'Could not export your applications.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    clearMessages();
    try {
      await deleteAccount();
      navigate('/login', { replace: true });
    } catch (error) {
      setDeleteOpen(false);
      setActionError(error.message || 'Could not delete your account. Please try again.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const counts = summary
    ? Object.fromEntries(summary.byStatus.map((entry) => [entry.status, entry.count]))
    : {};
  const strength = getPasswordStrength(passwordForm.newPassword);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h2>Profile &amp; Settings</h2>
          <p>Manage your account details, security and data.</p>
        </div>
      </div>

      {notice && (
        <Notice type="success" onClose={() => setNotice('')}>
          {notice}
        </Notice>
      )}
      {actionError && (
        <Notice type="error" onClose={() => setActionError('')}>
          {actionError}
        </Notice>
      )}

      <section className="card profile-hero">
        <div className="profile-hero-main">
          <span className="avatar-wrap">
            {user.avatarUrl ? (
              <img
                className="avatar avatar-xl avatar-img"
                src={user.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className={`avatar avatar-xl avatar-tone-${user.avatarColor || 'indigo'}`}>
                {getInitials(user.name)}
              </span>
            )}
          </span>
          <div className="profile-hero-info">
            <div className="profile-hero-row">
              <h3>{user.name}</h3>
              <span className={`provider-badge ${googleConnected ? 'provider-google' : 'provider-local'}`}>
                {googleConnected ? 'Google Connected' : 'Email & Password'}
              </span>
            </div>
            <p className="profile-email">{user.email}</p>
            <p className="muted small">Member since {formatDate(user.createdAt)}</p>

            {user.avatarUrl ? (
              <p className="muted small">Your Google profile photo is used as your avatar.</p>
            ) : (
              <div className="avatar-colors" role="group" aria-label="Avatar colour">
                <span className="avatar-colors-label">Avatar colour</span>
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color.key}
                    type="button"
                    className={`avatar-swatch avatar-tone-${color.key}${
                      (user.avatarColor || 'indigo') === color.key ? ' is-active' : ''
                    }`}
                    onClick={() => handleAvatarColor(color.key)}
                    disabled={Boolean(savingColor)}
                    aria-label={`${color.label} avatar colour`}
                    aria-pressed={(user.avatarColor || 'indigo') === color.key}
                    title={color.label}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="profile-stats" aria-label="Quick pipeline stats">
          <div className="profile-stat">
            <span>Total Apps</span>
            <strong>{summary ? summary.total : '\u2014'}</strong>
          </div>
          <div className="profile-stat">
            <span>Active Interviews</span>
            <strong>{summary ? counts.Interview || 0 : '\u2014'}</strong>
          </div>
          <div className="profile-stat">
            <span>Offers</span>
            <strong>{summary ? counts.Offer || 0 : '\u2014'}</strong>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Edit profile</h3>
              <span className="card-sub">Your name and regional preferences</span>
            </div>
          </div>
          <form onSubmit={handleProfileSave} noValidate>
            <div className="form-field">
              <label htmlFor="profile-name">Full name</label>
              <input
                id="profile-name"
                name="name"
                type="text"
                autoComplete="name"
                value={profileForm.name}
                onChange={handleProfileChange}
                className={profileErrors.name ? 'has-error' : ''}
                aria-invalid={Boolean(profileErrors.name)}
              />
              {profileErrors.name && (
                <p className="field-error" role="alert">
                  {profileErrors.name}
                </p>
              )}
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="profile-currency">Default currency</label>
                <select
                  id="profile-currency"
                  name="currency"
                  value={profileForm.currency}
                  onChange={handleProfileChange}
                >
                  <option value="INR">INR (&#8377;)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="profile-timezone">Timezone</label>
                <select
                  id="profile-timezone"
                  name="timezone"
                  value={profileForm.timezone}
                  onChange={handleProfileChange}
                >
                  {timezoneOptions.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="muted small profile-tz-note">
              Browser timezone detected as {getBrowserTimezone()}.
            </p>

            <div className="profile-form-actions">
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h3>Connected accounts</h3>
              <span className="card-sub">Sign-in methods linked to your account</span>
            </div>
          </div>
          <div className="connected-row">
            <span className="connected-icon" aria-hidden="true">
              <GoogleIcon size={19} />
            </span>
            <div className="connected-info">
              <strong>Google</strong>
              <small>
                {googleConnected
                  ? 'Connected. You can sign in with your Google account.'
                  : googleEnabled
                    ? 'Not connected yet. Link it to sign in with Google.'
                    : 'Google sign-in is not set up on this server yet.'}
              </small>
            </div>
            {googleConnected ? (
              <span className="provider-badge provider-google">
                <CheckCircleIcon size={13} />
                Connected
              </span>
            ) : googleEnabled ? (
              <a href="/api/auth/google?from=login" className="btn btn-secondary btn-sm">
                Connect Google
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled
                title="Google sign-in is not set up on this server yet"
              >
                Connect Google
              </button>
            )}
          </div>
        </section>
      </div>

      <section id="security" className="card profile-section">
        <div className="card-header">
          <div>
            <h3>Security &amp; password</h3>
            <span className="card-sub">Password and active sessions</span>
          </div>
        </div>

        <div className="security-grid">
          <div className="security-block">
            <h4 className="security-title">
              <LockIcon size={16} />
              {hasLocalPassword ? 'Change password' : 'Signed in with Google'}
            </h4>
            {!hasLocalPassword && (
              <p className="muted small">
                You sign in with Google. Add a password to also sign in with your email address.
              </p>
            )}
            <form onSubmit={handlePasswordSave} noValidate>
              {hasLocalPassword && (
                <div className="form-field">
                  <label htmlFor="current-password">Current password</label>
                  <input
                    id="current-password"
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    className={passwordErrors.currentPassword ? 'has-error' : ''}
                    aria-invalid={Boolean(passwordErrors.currentPassword)}
                  />
                  {passwordErrors.currentPassword && (
                    <p className="field-error" role="alert">
                      {passwordErrors.currentPassword}
                    </p>
                  )}
                </div>
              )}
              <div className="form-field">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  className={passwordErrors.newPassword ? 'has-error' : ''}
                  aria-invalid={Boolean(passwordErrors.newPassword)}
                />
                {passwordForm.newPassword && (
                  <div className={`password-strength strength-${strength.tone}`} aria-live="polite">
                    <div className="strength-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span key={step} className={step <= strength.score ? 'is-on' : ''} />
                      ))}
                    </div>
                    <span className="strength-label">{strength.label}</span>
                  </div>
                )}
                {passwordErrors.newPassword && (
                  <p className="field-error" role="alert">
                    {passwordErrors.newPassword}
                  </p>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="confirm-new-password">Confirm new password</label>
                <input
                  id="confirm-new-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  className={passwordErrors.confirmPassword ? 'has-error' : ''}
                  aria-invalid={Boolean(passwordErrors.confirmPassword)}
                />
                {passwordErrors.confirmPassword && (
                  <p className="field-error" role="alert">
                    {passwordErrors.confirmPassword}
                  </p>
                )}
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                {savingPassword
                  ? 'Saving...'
                  : hasLocalPassword
                    ? 'Update password'
                    : 'Set password'}
              </button>
            </form>
          </div>

          <div className="security-block">
            <h4 className="security-title">
              <DevicesIcon size={16} />
              Active sessions
            </h4>
            <p className="muted small">
              Sign out from every device, including this one. All existing sessions stop working
              right away.
            </p>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => setSignOutOpen(true)}
            >
              <DevicesIcon size={16} />
              Sign out everywhere
            </button>
          </div>
        </div>
      </section>

      <section className="card danger-zone">
        <div className="card-header">
          <div>
            <h3>Data &amp; danger zone</h3>
            <span className="card-sub">Export your data or delete your account</span>
          </div>
        </div>
        <div className="danger-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting}
          >
            <DownloadIcon size={16} />
            {exporting ? 'Exporting...' : 'Export all applications (CSV)'}
          </button>
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => setDeleteOpen(true)}
          >
            <TrashIcon size={16} />
            Delete account
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={signOutOpen}
        title="Sign out everywhere?"
        message="This ends your session on every device, including this one. You will need to log in again."
        confirmLabel="Sign out everywhere"
        loading={signingOutAll}
        onConfirm={handleSignOutEverywhere}
        onCancel={() => {
          if (!signingOutAll) setSignOutOpen(false);
        }}
      />

      <TypedDeleteDialog
        open={deleteOpen}
        loading={deletingAccount}
        onCancel={() => {
          if (!deletingAccount) setDeleteOpen(false);
        }}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
