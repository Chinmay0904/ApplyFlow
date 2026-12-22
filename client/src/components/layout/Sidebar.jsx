import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import dashboardApi from '../../api/dashboardApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ChartIcon,
  DashboardIcon,
  KanbanIcon,
  LinkIcon,
  LogOutIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  UserIcon,
  XIcon,
} from '../common/Icons.jsx';
import { getBrowserTimezone } from '../../utils/timezones.js';

const WORKSPACE_LINKS = [
  { to: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/applications', label: 'My Applications', Icon: BriefcaseIcon },
  { to: '/board', label: 'Pipeline Board', Icon: KanbanIcon },
  { to: '/follow-ups', label: 'Follow-ups', Icon: CalendarIcon, badge: true },
];

const TOOL_LINKS = [
  { to: '/analytics', label: 'Analytics', Icon: ChartIcon },
  { to: '/calendar', label: 'Calendar', Icon: CalendarIcon },
  { to: '/companies', label: 'Companies', Icon: BuildingIcon },
  { to: '/resources', label: 'Resumes & Links', Icon: LinkIcon },
];

function NavItem({ to, label, Icon, badgeCount, collapsed, onClose }) {
  const title = collapsed
    ? badgeCount > 0
      ? `${label} (${badgeCount})`
      : label
    : undefined;
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
      onClick={onClose}
      title={title}
      aria-label={badgeCount > 0 ? `${label}, ${badgeCount} need attention` : label}
    >
      <span className="nav-icon-wrap">
        <Icon size={18} />
        {badgeCount > 0 && (
          <span className="nav-count" aria-hidden="true">
            {badgeCount}
          </span>
        )}
      </span>
      <span className="nav-label">{label}</span>
    </NavLink>
  );
}

export default function Sidebar({ open, onClose, collapsed = false, onToggleCollapsed }) {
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

  return (
    <aside
      className={`sidebar${open ? ' is-open' : ''}${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Main navigation"
    >
      <div className="sidebar-head">
        <Link
          to="/dashboard"
          className="sidebar-logo sidebar-logo-link"
          title="Go to Dashboard"
          onClick={onClose}
        >
          <span className="logo-mark">A</span>
          <div className="sidebar-logo-text">
            <strong>ApplyFlow</strong>
            <span>Application tracker</span>
          </div>
        </Link>
        {onToggleCollapsed && (
          <button
            type="button"
            className="icon-btn sidebar-desktop-toggle"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={collapsed}
            title={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          >
            {collapsed ? <PanelLeftOpenIcon size={18} /> : <PanelLeftCloseIcon size={18} />}
          </button>
        )}
        <button
          type="button"
          className="icon-btn sidebar-mobile-close"
          onClick={onClose}
          aria-label="Close navigation"
          title="Close navigation"
        >
          <XIcon size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          <span className="sidebar-section-label">Workspace</span>
          <span className="sidebar-section-divider" aria-hidden="true" />
          {WORKSPACE_LINKS.map((item) => (
            <NavItem
              key={item.to}
              {...item}
              badgeCount={item.badge ? followUpCount : 0}
              collapsed={collapsed}
              onClose={onClose}
            />
          ))}
        </div>

        <div className="sidebar-section">
          <span className="sidebar-section-label">Tools &amp; Insights</span>
          <span className="sidebar-section-divider" aria-hidden="true" />
          {TOOL_LINKS.map((item) => (
            <NavItem key={item.to} {...item} collapsed={collapsed} onClose={onClose} />
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-section-label sidebar-account-label">Account</span>
        <span className="sidebar-section-divider sidebar-account-divider" aria-hidden="true" />
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          onClick={onClose}
          title={collapsed ? 'Profile & Settings' : undefined}
          aria-label="Profile & Settings"
        >
          <span className="nav-icon-wrap">
            <UserIcon size={18} />
          </span>
          <span className="nav-label">Profile &amp; Settings</span>
        </NavLink>
        <button
          type="button"
          className="nav-item nav-logout"
          onClick={handleLogout}
          disabled={busyAction}
          title={collapsed ? 'Logout' : undefined}
          aria-label="Logout"
        >
          <span className="nav-icon-wrap">
            <LogOutIcon size={18} />
          </span>
          <span className="nav-label">{busyAction ? 'Logging out...' : 'Logout'}</span>
        </button>
      </div>
    </aside>
  );
}
