import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto grid max-w-3xl animate-pulse gap-4 px-6 py-20" role="status">
        <span className="sr-only">Checking your session</span>
        <div className="h-8 w-48 rounded-lg bg-line" />
        <div className="h-4 w-64 max-w-full rounded-lg bg-line" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function AdminRoute() {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? <Outlet /> : <Navigate to="/events" replace />;
}
