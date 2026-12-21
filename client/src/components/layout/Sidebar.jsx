import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { BriefcaseIcon, CalendarIcon, DashboardIcon, LogOutIcon } from '../common/Icons.jsx';

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [busyAction, setBusyAction] = useState(false);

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
