import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-brand">
          <div className="auth-logo">
            <span className="logo-mark">A</span>
            <span>ApplyFlow</span>
          </div>
          <h1>Track every application. Never miss a follow-up.</h1>
          <p>
            ApplyFlow keeps your internships, interviews, assessments and deadlines in one clean
            workspace so you always know the next step.
          </p>
          <ul className="auth-points">
            <li>One pipeline for every job and internship</li>
            <li>Status tracking from wishlist to offer</li>
            <li>Follow-up reminders for interviews and assessments</li>
            <li>Live dashboard with real progress insights</li>
          </ul>
        </section>
        <section className="auth-card">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
