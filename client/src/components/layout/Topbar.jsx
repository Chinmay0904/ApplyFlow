import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  ChevronDownIcon,
  DevicesIcon,
  LogOutIcon,
  MenuIcon,
  PlusIcon,
  UserIcon,
} from '../common/Icons.jsx';

export function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/applications') return 'My Applications';
  if (pathname === '/applications/new') return 'Add Application';
  if (/^\/applications\/[^/]+\/edit$/.test(pathname)) return 'Edit Application';
  if (/^\/applications\/[^/]+$/.test(pathname)) return 'Application Details';
  if (pathname === '/follow-ups') return 'Follow-ups';
  if (pathname === '/board') return 'Pipeline Board';
  if (pathname === '/analytics') return 'Analytics';
  if (pathname === '/calendar') return 'Calendar';
  if (pathname === '/companies') return 'Companies';
  if (pathname === '/resources') return 'Resumes & Links';
  if (pathname === '/profile') return 'Profile & Settings';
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

// The add form is the only page that hides the topbar "Add Application" button.
const ROUTES_WITHOUT_TOPBAR_ADD = ['/applications/new'];

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuWrapRef = useRef(null);
  const title = getPageTitle(location.pathname);
  const showAddButton = !ROUTES_WITHOUT_TOPBAR_ADD.includes(location.pathname);

  // Close the menu after navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Close on outside click and Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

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
        <Link
          to="/dashboard"
          className="topbar-brand"
          title="Go to Dashboard"
          aria-label="ApplyFlow - Go to Dashboard"
        >
          <span className="logo-mark logo-mark-sm">A</span>
          <span>ApplyFlow</span>
        </Link>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        {showAddButton && (
          <Link
            to="/applications/new"
            className="btn btn-primary btn-sm topbar-add"
            aria-label="Add Application"
            title="Add Application"
          >
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        )}
        {user && (
          <div className="profile-menu-wrap" ref={menuWrapRef}>
            <button
              type="button"
              className="profile-chip"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Account menu for ${user.name}`}
            >
              <span className="avatar-wrap">
                {user.avatarUrl ? (
                  <img
                    className="avatar avatar-img"
                    src={user.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className={`avatar avatar-tone-${user.avatarColor || 'indigo'}`}>
                    {getInitials(user.name)}
                  </span>
                )}
                <span className="online-dot" aria-hidden="true" />
              </span>
              <span className="profile-text">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </span>
              <ChevronDownIcon size={15} className="profile-chevron" />
            </button>

            {menuOpen && (
              <div className="profile-menu" role="menu" aria-label="Account menu">
                <div className="profile-menu-head">
                  <span className="avatar-wrap">
                    {user.avatarUrl ? (
                      <img
                        className="avatar avatar-img"
                        src={user.avatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className={`avatar avatar-tone-${user.avatarColor || 'indigo'}`}>
                        {getInitials(user.name)}
                      </span>
                    )}
                  </span>
                  <span className="profile-menu-id">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </span>
                </div>
                <div className="profile-menu-divider" />
                <Link to="/profile" className="profile-menu-item" role="menuitem">
                  <UserIcon size={16} />
                  Profile &amp; Settings
                </Link>
                <Link to="/profile#security" className="profile-menu-item" role="menuitem">
                  <DevicesIcon size={16} />
                  Active Sessions / Security
                </Link>
                <div className="profile-menu-divider" />
                <button
                  type="button"
                  className="profile-menu-item profile-menu-logout"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  <LogOutIcon size={16} />
                  {loggingOut ? 'Logging out...' : 'Log out'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
