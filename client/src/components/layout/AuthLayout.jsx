import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  BriefcaseIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  DashboardIcon,
} from '../common/Icons.jsx';

const FEATURES = [
  {
    text: 'One pipeline for every job and internship',
    tone: 'indigo',
    Icon: BriefcaseIcon,
  },
  {
    text: 'Status tracking from wishlist to offer',
    tone: 'teal',
    Icon: CheckCircleIcon,
  },
  {
    text: 'Follow-up reminders for interviews and assessments',
    tone: 'amber',
    Icon: CalendarIcon,
  },
  {
    text: 'Live dashboard with real progress insights',
    tone: 'emerald',
    Icon: DashboardIcon,
  },
];

export default function AuthLayout() {
  const { user } = useAuth();
  const homePath = user ? '/dashboard' : '/login';

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-brand">
          <span className="auth-blob auth-blob-a" aria-hidden="true" />
          <span className="auth-blob auth-blob-b" aria-hidden="true" />
          <div className="auth-floats" aria-hidden="true">
            <span className="auth-float auth-float-a">
              <i />
              Interview
            </span>
            <span className="auth-float auth-float-b">
              <i />
              Offer
            </span>
          </div>

          <Link
            to={homePath}
            className="auth-logo auth-logo-link"
            title={user ? 'Go to Dashboard' : 'ApplyFlow'}
          >
            <span className="logo-mark">A</span>
            <span>ApplyFlow</span>
          </Link>
          <span className="auth-eyebrow">Application tracker</span>
          <h1>Track every application. Never miss a follow-up.</h1>
          <p>
            ApplyFlow keeps your internships, interviews, assessments and deadlines in one clean
            workspace.
          </p>
          <ul className="auth-points">
            {FEATURES.map((feature) => (
              <li key={feature.text}>
                <span className={`auth-check auth-check-${feature.tone}`} aria-hidden="true">
                  <CheckIcon size={13} />
                </span>
                <span className="auth-point-text">{feature.text}</span>
                <span
                  className={`auth-point-icon auth-point-icon-${feature.tone}`}
                  aria-hidden="true"
                >
                  <feature.Icon size={15} />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="auth-card">
          <div className="auth-mobile-head">
            <Link
              to={homePath}
              className="auth-mobile-brand"
              title={user ? 'Go to Dashboard' : 'ApplyFlow'}
            >
              <span className="logo-mark">A</span>
              <span>
                <strong>ApplyFlow</strong>
                <small>Application tracker</small>
              </span>
            </Link>
          </div>
          <Outlet />
        </section>
      </div>
    </div>
  );
}
