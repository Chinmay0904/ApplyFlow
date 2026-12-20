import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from '../components/common/LoadingState.jsx';

function SessionLoader() {
  return (
    <div className="page-loader">
      <LoadingState label="Checking your session..." />
    </div>
  );
}

/** Only logged-in users can open the nested routes. */
export function ProtectedRoute() {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <SessionLoader />;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return <Outlet />;
}

/** Login and Register are only for guests. */
export function PublicOnlyRoute() {
  const { user, initializing } = useAuth();

  if (initializing) return <SessionLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export default ProtectedRoute;
