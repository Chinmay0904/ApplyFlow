import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { MenuIcon, PlusIcon } from '../common/Icons.jsx';

export function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/applications') return 'My Applications';
  if (pathname === '/applications/new') return 'Add Application';
  if (/^\/applications\/[^/]+\/edit$/.test(pathname)) return 'Edit Application';
  if (/^\/applications\/[^/]+$/.test(pathname)) return 'Application Details';
  if (pathname === '/follow-ups') return 'Follow-ups';
  return 'ApplyFlow';
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

// Routes that already show their own "Add Application" button (or are the add form).
const ROUTES_WITHOUT_TOPBAR_ADD = ['/applications', '/applications/new'];

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const { user } = useAuth();
  const title = getPageTitle(location.pathname);
  const showAddButton = !ROUTES_WITHOUT_TOPBAR_ADD.includes(location.pathname);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <MenuIcon size={20} />
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        {showAddButton && (
          <Link to="/applications/new" className="btn btn-primary btn-sm topbar-add">
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        )}
        {user && (
          <div className="profile-chip" title={user.email}>
            <span className="avatar-wrap">
              {user.avatarUrl ? (
                <img
                  className="avatar avatar-img"
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="avatar">{getInitials(user.name)}</span>
              )}
              <span className="online-dot" aria-hidden="true" />
            </span>
            <span className="profile-text">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
