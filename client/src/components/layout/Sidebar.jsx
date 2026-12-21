import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import dashboardApi from '../../api/dashboardApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { BriefcaseIcon, CalendarIcon, DashboardIcon, LogOutIcon } from '../common/Icons.jsx';
import { getBrowserTimezone } from '../../utils/timezones.js';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busyAction, setBusyAction] = useState(false);
  const [followUpCount, setFollowUpCount] = useState(0);

  useEffect(() => {
    let active = true;
    const tz = user?.timezone || getBrowserTimezone();
    Promise.resolve(dashboardApi.getFollowUpCount?.({ tz }))
      .then((data) => {
        if (active && data) setFollowUpCount(data.total || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname, user?.timezone]);

  const handleLogout = async () => {
    setBusyAction(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setBusyAction(false);
    }
  };

  const navClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`;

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
          {followUpCount > 0 && (
            <span className="nav-count" aria-label={`${followUpCount} follow-ups need attention`}>
              {followUpCount}
            </span>
          )}
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="nav-item nav-logout"
          onClick={handleLogout}
          disabled={busyAction}
        >
          <LogOutIcon size={18} />
          {busyAction ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </aside>
  );
}
