import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  BriefcaseIcon,
  CalendarIcon,
  DashboardIcon,
  DevicesIcon,
  LogOutIcon,
} from '../common/Icons.jsx';

export default function Sidebar({ open, onClose }) {
  const { logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');

  const handleLogout = async () => {
    setError('');
    setBusyAction('logout');
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setBusyAction('');
    }
  };

  const handleLogoutAll = async () => {
    setError('');
    setBusyAction('logoutAll');
    try {
      await logoutAll();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign out from all devices. Please try again.');
    } finally {
      setBusyAction('');
    }
  };

  const navClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`;
  const busy = Boolean(busyAction);

  return (
    <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="sidebar-logo">
        <span className="logo-mark">A</span>
        <div>
          <strong>ApplyFlow</strong>
          <span>Application tracker</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Workspace</span>
        <NavLink to="/dashboard" className={navClass} onClick={onClose}>
          <DashboardIcon size={18} />
          Dashboard
        </NavLink>
        <NavLink to="/applications" className={navClass} onClick={onClose}>
          <BriefcaseIcon size={18} />
          My Applications
        </NavLink>
        <NavLink to="/follow-ups" className={navClass} onClick={onClose}>
          <CalendarIcon size={18} />
          Follow-ups
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        {error && (
          <p className="sidebar-error" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className="nav-item nav-logout"
          onClick={handleLogout}
          disabled={busy}
        >
          <LogOutIcon size={18} />
          {busyAction === 'logout' ? 'Logging out...' : 'Logout'}
        </button>
        <button
          type="button"
          className="nav-item nav-logout-all"
          onClick={handleLogoutAll}
          disabled={busy}
          title="Ends your session on every device"
        >
          <DevicesIcon size={18} />
          {busyAction === 'logoutAll' ? 'Signing out...' : 'Sign out everywhere'}
        </button>
      </div>
    </aside>
  );
}
