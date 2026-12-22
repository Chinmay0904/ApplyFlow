import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './routes/ProtectedRoute.jsx';
import Layout from './components/layout/Layout.jsx';
import AuthLayout from './components/layout/AuthLayout.jsx';
import LoadingState from './components/common/LoadingState.jsx';

// Each page is loaded on demand, so heavy dependencies (for example Recharts on the
// dashboard) are not part of the first download.
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Applications = lazy(() => import('./pages/Applications.jsx'));
const AddApplication = lazy(() => import('./pages/AddApplication.jsx'));
const EditApplication = lazy(() => import('./pages/EditApplication.jsx'));
const ApplicationDetails = lazy(() => import('./pages/ApplicationDetails.jsx'));
const FollowUps = lazy(() => import('./pages/FollowUps.jsx'));
const PipelineBoard = lazy(() => import('./pages/PipelineBoard.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Calendar = lazy(() => import('./pages/Calendar.jsx'));
const Companies = lazy(() => import('./pages/Companies.jsx'));
const Resources = lazy(() => import('./pages/Resources.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="route-loading">
          <LoadingState label="Loading page..." />
        </div>
      }
    >
      <Routes>
        {/* Public pages (guests only) */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
        </Route>

        {/* Protected pages (logged-in users only) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/applications/new" element={<AddApplication />} />
            <Route path="/applications/:id" element={<ApplicationDetails />} />
            <Route path="/applications/:id/edit" element={<EditApplication />} />
            <Route path="/follow-ups" element={<FollowUps />} />
            <Route path="/board" element={<PipelineBoard />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
