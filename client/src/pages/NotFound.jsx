import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="notfound">
      <p className="notfound-code">404</p>
      <h2>Page not found</h2>
      <p>The page you are looking for does not exist or was moved.</p>
      <Link to="/dashboard" className="btn btn-primary">
        Back to dashboard
      </Link>
    </div>
  );
}
